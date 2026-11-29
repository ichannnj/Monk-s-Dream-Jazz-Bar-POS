-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Master Costing Upsert RPC & BAR & CAFE Seed
-- Migration: 20261129000003_seed_bar_cafe_master_costing.sql
-- ==============================================================================

-- 1. Idempotent Batch Upsert RPC for Master Costing (Spreadsheet / Bulk Import)
CREATE OR REPLACE FUNCTION public.upsert_inventory_master_batch(p_items JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row RECORD;
  v_supplier_id UUID;
  v_category_id UUID;
  v_legacy_cat public.inventory_category;
  v_net_vat NUMERIC(12, 4);
  v_unit_cost NUMERIC(12, 4);
  v_pack_size NUMERIC(12, 4);
  v_yield NUMERIC(6, 4);
  v_uom TEXT;
  v_upserted INTEGER := 0;
BEGIN
  FOR v_row IN
    SELECT * FROM jsonb_to_recordset(p_items) AS x(
      sku TEXT,
      name TEXT,
      item_name TEXT,
      description TEXT,
      brand TEXT,
      supplier_name TEXT,
      department TEXT,
      category_slug TEXT,
      purchase_unit TEXT,
      pack_size NUMERIC,
      unit TEXT,
      yield_percent NUMERIC,
      is_vat_exempt BOOLEAN,
      purchase_price_gross NUMERIC,
      min_alert_level NUMERIC
    )
  LOOP
    v_supplier_id := NULL;
    IF NULLIF(trim(COALESCE(v_row.supplier_name, '')), '') IS NOT NULL THEN
      INSERT INTO public.suppliers (name)
      VALUES (trim(v_row.supplier_name))
      ON CONFLICT (name) DO NOTHING;

      SELECT id INTO v_supplier_id
      FROM public.suppliers
      WHERE name = trim(v_row.supplier_name);
    END IF;

    SELECT id INTO v_category_id
    FROM public.inventory_categories
    WHERE slug = COALESCE(v_row.category_slug, 'SPIRITS_LIQUOR')
    LIMIT 1;

    v_legacy_cat := CASE COALESCE(v_row.category_slug, 'SPIRITS_LIQUOR')
      WHEN 'COFFEE_BEANS' THEN 'COFFEE_TEA'
      WHEN 'SPECIAL_POWDERS' THEN 'COFFEE_TEA'
      WHEN 'COFFEE_TEA' THEN 'COFFEE_TEA'
      WHEN 'ALCOHOLIC_BEVERAGES' THEN 'SPIRITS_LIQUOR'
      WHEN 'SPIRITS_LIQUOR' THEN 'SPIRITS_LIQUOR'
      WHEN 'WINE_BEER' THEN 'WINE_BEER'
      WHEN 'BEVERAGE_SYRUPS_MIXERS' THEN 'SYRUPS_MIXERS'
      WHEN 'MIXERS_SODAS' THEN 'SYRUPS_MIXERS'
      WHEN 'NON_ALCOHOLIC_BEVERAGES' THEN 'SYRUPS_MIXERS'
      WHEN 'SYRUPS_MIXERS' THEN 'SYRUPS_MIXERS'
      WHEN 'CHEESE_DAIRY' THEN 'DAIRY_PLANT'
      WHEN 'DAIRY_PLANT' THEN 'DAIRY_PLANT'
      WHEN 'GARNISH' THEN 'PRODUCE'
      WHEN 'FRUITS_GREENS' THEN 'PRODUCE'
      WHEN 'PRODUCE' THEN 'PRODUCE'
      WHEN 'MEAT_COLD_CUTS' THEN 'KITCHEN_MEAT'
      WHEN 'KITCHEN_MEAT' THEN 'KITCHEN_MEAT'
      WHEN 'PACKAGING' THEN 'PACKAGING'
      ELSE 'DRY_GOODS'
    END;

    v_uom := CASE lower(trim(COALESCE(v_row.unit, 'ml')))
      WHEN 'grams' THEN 'g'
      WHEN 'gram' THEN 'g'
      WHEN 'gm' THEN 'g'
      ELSE lower(trim(COALESCE(v_row.unit, 'ml')))
    END;

    v_pack_size := GREATEST(COALESCE(v_row.pack_size, 1), 0.0001);
    v_yield := LEAST(1.0000, GREATEST(COALESCE(v_row.yield_percent, 1.0000), 0.0001));

    v_net_vat := CASE
      WHEN COALESCE(v_row.is_vat_exempt, false) THEN round(COALESCE(v_row.purchase_price_gross, 0)::numeric, 4)
      ELSE round((COALESCE(v_row.purchase_price_gross, 0) / 1.12)::numeric, 4)
    END;

    v_unit_cost := round((COALESCE(v_row.purchase_price_gross, 0) / (v_pack_size * v_yield))::numeric, 4);

    INSERT INTO public.inventory_items (
      sku, name, item_name, description, brand, category, category_id, department,
      unit, purchase_unit, pack_size, yield_percent, is_vat_exempt,
      purchase_price_gross, purchase_price_net_vat, last_purchase_cost, unit_cost,
      min_alert_level, supplier_id, supplier_name
    ) VALUES (
      v_row.sku,
      v_row.name,
      COALESCE(v_row.item_name, v_row.name),
      v_row.description,
      v_row.brand,
      v_legacy_cat,
      v_category_id,
      COALESCE(v_row.department, 'BAR')::public.inventory_department,
      v_uom,
      COALESCE(v_row.purchase_unit, 'bottle'),
      v_pack_size,
      v_yield,
      COALESCE(v_row.is_vat_exempt, false),
      COALESCE(v_row.purchase_price_gross, 0),
      v_net_vat,
      v_unit_cost,
      v_unit_cost,
      COALESCE(v_row.min_alert_level, 1),
      v_supplier_id,
      v_row.supplier_name
    )
    ON CONFLICT (sku) DO UPDATE SET
      name = EXCLUDED.name,
      item_name = EXCLUDED.item_name,
      description = EXCLUDED.description,
      brand = EXCLUDED.brand,
      category = EXCLUDED.category,
      category_id = EXCLUDED.category_id,
      department = EXCLUDED.department,
      unit = EXCLUDED.unit,
      purchase_unit = EXCLUDED.purchase_unit,
      pack_size = EXCLUDED.pack_size,
      yield_percent = EXCLUDED.yield_percent,
      is_vat_exempt = EXCLUDED.is_vat_exempt,
      purchase_price_gross = EXCLUDED.purchase_price_gross,
      purchase_price_net_vat = EXCLUDED.purchase_price_net_vat,
      last_purchase_cost = EXCLUDED.last_purchase_cost,
      unit_cost = EXCLUDED.unit_cost,
      supplier_id = COALESCE(EXCLUDED.supplier_id, public.inventory_items.supplier_id),
      supplier_name = COALESCE(EXCLUDED.supplier_name, public.inventory_items.supplier_name),
      updated_at = now();

    v_upserted := v_upserted + 1;
  END LOOP;

  RETURN jsonb_build_object('success', true, 'upsertedCount', v_upserted);
END;
$$;

-- 2. Seed BAR & CAFE Master Costing Items from WIP_NOV_A-Z_Ingredient_Costing
SELECT public.upsert_inventory_master_batch('[
  {"sku":"BAR-TEQ-1800","name":"Tequila - 1800 Blanco","item_name":"Tequila","description":"1800 Blanco","brand":"1800","supplier_name":"Alcoline","department":"BAR","category_slug":"ALCOHOLIC_BEVERAGES","purchase_unit":"bottle","pack_size":750,"unit":"ml","yield_percent":0.98,"is_vat_exempt":false,"purchase_price_gross":1299,"min_alert_level":750},
  {"sku":"BAR-RUM-BAC","name":"Rum - White (Bacardi)","item_name":"Rum","description":"White","brand":"Bacardi","supplier_name":"Alcoline","department":"BAR","category_slug":"ALCOHOLIC_BEVERAGES","purchase_unit":"bottle","pack_size":750,"unit":"ml","yield_percent":0.98,"is_vat_exempt":false,"purchase_price_gross":650,"min_alert_level":750},
  {"sku":"BAR-RUM-COC","name":"Coconut Rum (Orchid)","item_name":"Coconut Rum","description":null,"brand":"Orchid","supplier_name":"LiquorExpress.PH","department":"BAR","category_slug":"ALCOHOLIC_BEVERAGES","purchase_unit":"bottle","pack_size":700,"unit":"ml","yield_percent":0.97,"is_vat_exempt":false,"purchase_price_gross":362,"min_alert_level":700},
  {"sku":"BAR-LIQ-CAMP","name":"Italian Liqueur - Red Bitter (Campari)","item_name":"Italian Liqueur","description":"Red Bitter","brand":"Campari","supplier_name":"Alcoline","department":"BAR","category_slug":"ALCOHOLIC_BEVERAGES","purchase_unit":"bottle","pack_size":750,"unit":"ml","yield_percent":0.97,"is_vat_exempt":false,"purchase_price_gross":1290,"min_alert_level":750},
  {"sku":"BAR-LIQ-MAN","name":"Calamansi Liqueur (Manille)","item_name":"Calamansi Liqueur","description":null,"brand":"Manille","supplier_name":"Marketplace","department":"BAR","category_slug":"ALCOHOLIC_BEVERAGES","purchase_unit":"bottle","pack_size":750,"unit":"ml","yield_percent":0.98,"is_vat_exempt":false,"purchase_price_gross":862,"min_alert_level":750},
  {"sku":"BAR-LIQ-TSEC","name":"Triple Sec Liqueur (Orchid)","item_name":"Triple Sec Liquer","description":null,"brand":"Orchid","supplier_name":"LiquorExpress.PH","department":"BAR","category_slug":"ALCOHOLIC_BEVERAGES","purchase_unit":"bottle","pack_size":700,"unit":"ml","yield_percent":0.97,"is_vat_exempt":false,"purchase_price_gross":392,"min_alert_level":700},
  {"sku":"BAR-BIT-ANG","name":"Angostura Bitters","item_name":"Angostura Bitters","description":null,"brand":"Angostura","supplier_name":null,"department":"BAR","category_slug":"ALCOHOLIC_BEVERAGES","purchase_unit":"bottle","pack_size":200,"unit":"ml","yield_percent":0.97,"is_vat_exempt":false,"purchase_price_gross":774,"min_alert_level":200},
  {"sku":"BAR-MIX-SODA","name":"Soda Water (Schweppes)","item_name":"Soda Water","description":null,"brand":"Schweppes","supplier_name":"Marketplace","department":"BAR","category_slug":"MIXERS_SODAS","purchase_unit":"can","pack_size":320,"unit":"ml","yield_percent":0.97,"is_vat_exempt":false,"purchase_price_gross":47,"min_alert_level":1920},
  {"sku":"BAR-MIX-TONIC","name":"Tonic Water (Schweppes)","item_name":"Tonic Water","description":null,"brand":"Schweppes","supplier_name":"Marketplace","department":"BAR","category_slug":"MIXERS_SODAS","purchase_unit":"can","pack_size":320,"unit":"ml","yield_percent":0.97,"is_vat_exempt":false,"purchase_price_gross":47,"min_alert_level":1920},
  {"sku":"BAR-SYR-ELDER","name":"Elderflower Syrup (Monin)","item_name":"Elderflower","description":"Syrup","brand":"Monin","supplier_name":"Syrup Depot","department":"BAR","category_slug":"BEVERAGE_SYRUPS_MIXERS","purchase_unit":"bottle","pack_size":700,"unit":"ml","yield_percent":0.98,"is_vat_exempt":false,"purchase_price_gross":683,"min_alert_level":700},
  {"sku":"BAR-SYR-ROSE","name":"Rose Syrup (Monin)","item_name":"Rose","description":"Syrup","brand":"Monin","supplier_name":"Syrup Depot","department":"BAR","category_slug":"BEVERAGE_SYRUPS_MIXERS","purchase_unit":"bottle","pack_size":700,"unit":"ml","yield_percent":0.98,"is_vat_exempt":false,"purchase_price_gross":683,"min_alert_level":700},
  {"sku":"BAR-SYR-VAN","name":"Vanilla Syrup (Monin)","item_name":"Syrup, Vanilla","description":null,"brand":"Monin","supplier_name":"Syrup Depot","department":"CAFE","category_slug":"BEVERAGE_SYRUPS_MIXERS","purchase_unit":"bottle","pack_size":1000,"unit":"ml","yield_percent":0.95,"is_vat_exempt":false,"purchase_price_gross":854,"min_alert_level":1000},
  {"sku":"BAR-GAR-DLEM","name":"Dehydrated Lemon","item_name":"Dehydrated Lemon","description":null,"brand":null,"supplier_name":"Shoppee - Blends and Brews","department":"BAR","category_slug":"GARNISH","purchase_unit":"pack","pack_size":100,"unit":"g","yield_percent":1.00,"is_vat_exempt":false,"purchase_price_gross":229,"min_alert_level":100},
  {"sku":"BAR-GAR-DORA","name":"Dehydrated Orange","item_name":"Dehydrated Orange","description":null,"brand":null,"supplier_name":"Shoppee - Blends and Brews","department":"BAR","category_slug":"GARNISH","purchase_unit":"pack","pack_size":100,"unit":"g","yield_percent":1.00,"is_vat_exempt":false,"purchase_price_gross":183,"min_alert_level":100},
  {"sku":"BAR-GAR-HIB500","name":"Dried Hibiscus (500g)","item_name":"Dried Hibiscus","description":null,"brand":null,"supplier_name":"Shoppee - The Healthy Basket","department":"BAR","category_slug":"GARNISH","purchase_unit":"pack","pack_size":500,"unit":"g","yield_percent":1.00,"is_vat_exempt":true,"purchase_price_gross":596,"min_alert_level":250},
  {"sku":"CAFE-MILK-FF","name":"Fresh Full Cream Milk (Farm Fresh)","item_name":"Milk","description":"Fresh full cream milk","brand":"Farm Fresh","supplier_name":"Marketplace","department":"CAFE","category_slug":"CHEESE_DAIRY","purchase_unit":"pack","pack_size":1000,"unit":"ml","yield_percent":0.95,"is_vat_exempt":false,"purchase_price_gross":195,"min_alert_level":3000},
  {"sku":"CAFE-CREAM-EV","name":"Whipping Cream Excellence (Elle & Vire)","item_name":"Whipping Cream","description":"Excellence","brand":"Elle & vire","supplier_name":"Marketplace","department":"CAFE","category_slug":"CHEESE_DAIRY","purchase_unit":"pack","pack_size":1000,"unit":"ml","yield_percent":0.90,"is_vat_exempt":false,"purchase_price_gross":629,"min_alert_level":1000},
  {"sku":"CAFE-BEAN-ESP","name":"Espresso Beans (Vietnam & Brazil)","item_name":"Espresso Beans","description":"Vietnam and Brazil","brand":"Pocket Rockets","supplier_name":"Roastery Lab","department":"CAFE","category_slug":"COFFEE_BEANS","purchase_unit":"bag","pack_size":1000,"unit":"g","yield_percent":0.98,"is_vat_exempt":false,"purchase_price_gross":1850,"min_alert_level":2000}
]'::jsonb);
