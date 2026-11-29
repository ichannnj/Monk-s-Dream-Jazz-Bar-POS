-- ==============================================================================
-- Monk's Dream Jazz Bar POS — BIR RMO No. 24-2023 Slice 4:
-- Transactional Push Outbox, EIS Sales Data Transmission, & TWG Demo Receiver
-- Migration: 20261129000004_bir_push_outbox_and_transmission.sql
-- ==============================================================================

-- 1. Sales Data Outbox Queue (RMO 24-2023 specs j, m)
CREATE TABLE IF NOT EXISTS public.sales_transmission_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (event_type IN ('SALES_INVOICE', 'INVOICE_ADJUSTMENT', 'Z_READING')),
  document_number TEXT NOT NULL,
  terminal_id TEXT NOT NULL DEFAULT 'TILL-1',
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  payload_sha256 TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SENT', 'FAILED')),
  attempt_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  next_retry_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at TIMESTAMPTZ,
  receiver_ack_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sales_tx_queue_status
  ON public.sales_transmission_queue (status, created_at DESC);

ALTER TABLE public.sales_transmission_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read on sales_transmission_queue" ON public.sales_transmission_queue;
CREATE POLICY "Allow read on sales_transmission_queue"
  ON public.sales_transmission_queue
  FOR SELECT TO anon, authenticated
  USING (true);

-- 2. Immutable Transmission Delivery Logs
CREATE TABLE IF NOT EXISTS public.sales_transmission_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  queue_id UUID REFERENCES public.sales_transmission_queue(id) ON DELETE CASCADE,
  document_number TEXT NOT NULL,
  endpoint_url TEXT,
  http_status INTEGER,
  ack_id TEXT,
  response_body TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sales_tx_logs_created
  ON public.sales_transmission_logs (created_at DESC);

ALTER TABLE public.sales_transmission_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read on sales_transmission_logs" ON public.sales_transmission_logs;
CREATE POLICY "Allow read on sales_transmission_logs"
  ON public.sales_transmission_logs
  FOR SELECT TO anon, authenticated
  USING (true);

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.sales_transmission_queue;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 3. Auto-Enqueue Triggers on Payments, Adjustments, and Z-Readings
CREATE OR REPLACE FUNCTION public.trg_fn_enqueue_sales_transmission()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_bir public.bir_compliance_settings%ROWTYPE;
  v_event_type TEXT;
  v_doc_no TEXT;
  v_payload JSONB;
  v_hash TEXT;
BEGIN
  SELECT * INTO v_bir
  FROM public.bir_compliance_settings
  WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;

  IF TG_TABLE_NAME = 'payments' THEN
    -- Skip Comp slips from EIS sales transmission; split tenders enqueue once per SI
    IF COALESCE(NEW.document_type, 'RECEIPT') = 'COMP' THEN
      RETURN NEW;
    END IF;
    IF EXISTS (
      SELECT 1 FROM public.sales_transmission_queue
      WHERE event_type = 'SALES_INVOICE' AND document_number = COALESCE(NEW.receipt_number, NEW.id::text)
    ) THEN
      RETURN NEW;
    END IF;
    v_event_type := 'SALES_INVOICE';
    v_doc_no := COALESCE(NEW.receipt_number, NEW.id::text);
    v_payload := jsonb_build_object(
      'schemaVersion', 'BIR-EIS-1.0',
      'eventType', v_event_type,
      'invoiceNumber', v_doc_no,
      'documentType', COALESCE(NEW.document_type, 'RECEIPT'),
      'resetCounter', COALESCE(NEW.reset_counter, 0),
      'sellerTin', v_bir.tin,
      'branchCode', v_bir.branch_code,
      'min', v_bir.min_number,
      'terminalId', COALESCE(NEW.terminal_id, 'TILL-1'),
      'buyerName', COALESCE(NEW.buyer_name, 'CASH CUSTOMER'),
      'buyerTin', NEW.buyer_tin,
      'vatableSales', NEW.vatable_sales,
      'vatAmount', NEW.vat_amount,
      'vatExemptSales', NEW.vat_exempt_sales,
      'discountAmount', NEW.discount_amount,
      'serviceCharge', NEW.service_charge,
      'totalAmount', NEW.amount,
      'validationSeal', NEW.validation_seal,
      'recordHash', NEW.record_hash,
      'issuedAt', NEW.created_at
    );
  ELSIF TG_TABLE_NAME = 'invoice_adjustments' THEN
    v_event_type := 'INVOICE_ADJUSTMENT';
    v_doc_no := NEW.adjustment_number;
    v_payload := jsonb_build_object(
      'schemaVersion', 'BIR-EIS-1.0',
      'eventType', v_event_type,
      'adjustmentNumber', v_doc_no,
      'originalInvoiceNumber', NEW.original_receipt_number,
      'adjustmentType', NEW.adjustment_type,
      'sellerTin', v_bir.tin,
      'branchCode', v_bir.branch_code,
      'min', v_bir.min_number,
      'amount', NEW.amount,
      'vatAmount', NEW.vat_amount,
      'reason', NEW.reason,
      'validationSeal', NEW.validation_seal,
      'recordHash', NEW.record_hash,
      'issuedAt', NEW.created_at
    );
  ELSE
    v_event_type := 'Z_READING';
    v_doc_no := 'Z-' || lpad(NEW.z_number::text, 6, '0');
    v_payload := jsonb_build_object(
      'schemaVersion', 'BIR-EIS-1.0',
      'eventType', v_event_type,
      'zNumber', NEW.z_number,
      'sellerTin', v_bir.tin,
      'branchCode', v_bir.branch_code,
      'min', v_bir.min_number,
      'resetCounter', NEW.reset_counter,
      'oldGrandTotal', NEW.old_grand_total,
      'newGrandTotal', NEW.new_grand_total,
      'grossSales', NEW.gross_sales,
      'netSales', NEW.net_sales,
      'vatableSales', NEW.vatable_sales,
      'vatAmount', NEW.vat_amount,
      'validationSeal', NEW.validation_seal,
      'closedAt', NEW.closed_at
    );
  END IF;

  v_hash := public.compute_bir_sha256(v_payload::text);

  INSERT INTO public.sales_transmission_queue (
    event_type, document_number, terminal_id, payload_json, payload_sha256, status
  ) VALUES (
    v_event_type, v_doc_no, COALESCE(v_bir.terminal_id, 'TILL-1'), v_payload, v_hash, 'PENDING'
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tx_enqueue_payment ON public.payments;
CREATE TRIGGER trg_tx_enqueue_payment
  AFTER INSERT ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_enqueue_sales_transmission();

DROP TRIGGER IF EXISTS trg_tx_enqueue_adjustment ON public.invoice_adjustments;
CREATE TRIGGER trg_tx_enqueue_adjustment
  AFTER INSERT ON public.invoice_adjustments
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_enqueue_sales_transmission();

DROP TRIGGER IF EXISTS trg_tx_enqueue_z_reading ON public.pos_z_readings;
CREATE TRIGGER trg_tx_enqueue_z_reading
  AFTER INSERT ON public.pos_z_readings
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_enqueue_sales_transmission();

-- 4. Push Result & TWG Sandbox Receiver RPCs
CREATE OR REPLACE FUNCTION public.mark_transmission_result(
  p_queue_id UUID,
  p_success BOOLEAN,
  p_http_status INT DEFAULT 200,
  p_ack_id TEXT DEFAULT NULL,
  p_response_body TEXT DEFAULT NULL,
  p_endpoint_url TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_row public.sales_transmission_queue%ROWTYPE;
BEGIN
  SELECT * INTO v_row FROM public.sales_transmission_queue WHERE id = p_queue_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Queue item not found: %', p_queue_id;
  END IF;

  IF p_success THEN
    UPDATE public.sales_transmission_queue
    SET status = 'SENT',
        attempt_count = attempt_count + 1,
        sent_at = now(),
        receiver_ack_id = COALESCE(p_ack_id, 'ACK-' || upper(substr(id::text, 1, 8))),
        last_error = NULL
    WHERE id = p_queue_id;
  ELSE
    UPDATE public.sales_transmission_queue
    SET status = 'FAILED',
        attempt_count = attempt_count + 1,
        last_error = COALESCE(p_response_body, 'HTTP ' || COALESCE(p_http_status, 500)::text),
        next_retry_at = now() + (interval '1 minute' * POWER(2, LEAST(attempt_count, 6)))
    WHERE id = p_queue_id;
  END IF;

  INSERT INTO public.sales_transmission_logs (
    queue_id, document_number, endpoint_url, http_status, ack_id, response_body
  ) VALUES (
    p_queue_id, v_row.document_number, COALESCE(p_endpoint_url, 'BIR-EIS-SANDBOX'),
    p_http_status, p_ack_id, p_response_body
  );

  PERFORM public.log_pos_activity(
    'TRANSMISSION',
    CASE WHEN p_success THEN 'SALES_DATA_PUSH_ACK' ELSE 'SALES_DATA_PUSH_FAILED' END,
    NULL, 'Push Dispatcher', 'system', v_row.terminal_id,
    'sales_transmission_queue', p_queue_id::text, v_row.document_number,
    NULL, jsonb_build_object('http_status', p_http_status, 'ack_id', p_ack_id), '{}'::jsonb
  );

  RETURN jsonb_build_object('success', p_success, 'queue_id', p_queue_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.dispatch_twg_sandbox_push(
  p_queue_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_rec RECORD;
  v_count INT := 0;
  v_ack TEXT;
BEGIN
  FOR v_rec IN
    SELECT id, document_number, payload_sha256
    FROM public.sales_transmission_queue
    WHERE (p_queue_id IS NULL AND status IN ('PENDING', 'FAILED'))
       OR (id = p_queue_id)
    ORDER BY created_at ASC
    LIMIT 50
  LOOP
    v_ack := 'BIR-TWG-ACK-' || upper(substr(v_rec.payload_sha256, 1, 10));
    PERFORM public.mark_transmission_result(
      v_rec.id,
      true,
      200,
      v_ack,
      '{"status":"ACCEPTED","receiver":"BIR-EIS-TWG-SANDBOX"}'
    );
    v_count := v_count + 1;
  END LOOP;

  RETURN jsonb_build_object('dispatched_count', v_count);
END;
$$;
