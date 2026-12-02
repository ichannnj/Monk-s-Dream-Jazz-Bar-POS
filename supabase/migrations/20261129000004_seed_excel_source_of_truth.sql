-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Excel Source-of-Truth Inventory Seeding
-- Source: WIP_NOV_A-Z_Ingredient_Costing (1) copy.xlsx
-- ==============================================================================
BEGIN;

-- 1. Seed all unique Excel suppliers
INSERT INTO public.suppliers (name)
SELECT 'Alcoline'
WHERE NOT EXISTS (SELECT 1 FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline'));
INSERT INTO public.suppliers (name)
SELECT 'Bacchus'
WHERE NOT EXISTS (SELECT 1 FROM public.suppliers WHERE LOWER(name) = LOWER('Bacchus'));
INSERT INTO public.suppliers (name)
SELECT 'LiquorExpress.PH'
WHERE NOT EXISTS (SELECT 1 FROM public.suppliers WHERE LOWER(name) = LOWER('LiquorExpress.PH'));
INSERT INTO public.suppliers (name)
SELECT 'Marketplace'
WHERE NOT EXISTS (SELECT 1 FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace'));
INSERT INTO public.suppliers (name)
SELECT 'Roastery Lab'
WHERE NOT EXISTS (SELECT 1 FROM public.suppliers WHERE LOWER(name) = LOWER('Roastery Lab'));
INSERT INTO public.suppliers (name)
SELECT 'SM Kultura'
WHERE NOT EXISTS (SELECT 1 FROM public.suppliers WHERE LOWER(name) = LOWER('SM Kultura'));
INSERT INTO public.suppliers (name)
SELECT 'Santis'
WHERE NOT EXISTS (SELECT 1 FROM public.suppliers WHERE LOWER(name) = LOWER('Santis'));
INSERT INTO public.suppliers (name)
SELECT 'Shoppee'
WHERE NOT EXISTS (SELECT 1 FROM public.suppliers WHERE LOWER(name) = LOWER('Shoppee'));
INSERT INTO public.suppliers (name)
SELECT 'Shoppee - Blends and Brews'
WHERE NOT EXISTS (SELECT 1 FROM public.suppliers WHERE LOWER(name) = LOWER('Shoppee - Blends and Brews'));
INSERT INTO public.suppliers (name)
SELECT 'Shoppee - The Healthy Basket'
WHERE NOT EXISTS (SELECT 1 FROM public.suppliers WHERE LOWER(name) = LOWER('Shoppee - The Healthy Basket'));
INSERT INTO public.suppliers (name)
SELECT 'Syrup Depot'
WHERE NOT EXISTS (SELECT 1 FROM public.suppliers WHERE LOWER(name) = LOWER('Syrup Depot'));

-- 2. Sync all Excel inventory categories
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'ALCOHOLIC_BEVERAGES', 'Alcoholic Beverages', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') OR slug = 'ALCOHOLIC_BEVERAGES');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'AROMATIC_BITTERS', 'Aromatic Bitters', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Aromatic Bitters') OR slug = 'AROMATIC_BITTERS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'AROMATIC_LEAVES', 'Aromatic Leaves', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Aromatic Leaves') OR slug = 'AROMATIC_LEAVES');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'BAKING_DRY_GOODS', 'Baking & Dry Goods', 'KITCHEN'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') OR slug = 'BAKING_DRY_GOODS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'BEANS', 'Beans', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beans') OR slug = 'BEANS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'BEER', 'Beer', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beer') OR slug = 'BEER');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'BEVERAGE_SYRUPS_MIXERS', 'Beverage Syrups & Mixers', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') OR slug = 'BEVERAGE_SYRUPS_MIXERS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'CANNED_PROCESSED_GOODS', 'Canned & Processed Goods', 'KITCHEN'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') OR slug = 'CANNED_PROCESSED_GOODS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'CHEESE_DAIRY', 'Cheese & Dairy', 'KITCHEN'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cheese & Dairy') OR slug = 'CHEESE_DAIRY');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'COFFEE_BEANS', 'Coffee Beans', 'CAFE'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Coffee Beans') OR slug = 'COFFEE_BEANS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'CONDIMENTS_SAUCES', 'Condiments & Sauces', 'KITCHEN'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') OR slug = 'CONDIMENTS_SAUCES');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'COOKING_OILS', 'Cooking Oils', 'KITCHEN'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cooking Oils') OR slug = 'COOKING_OILS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'DRIED_FRUIT_GARNISHES', 'Dried Fruit Garnishes', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Dried Fruit Garnishes') OR slug = 'DRIED_FRUIT_GARNISHES');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'EGG', 'Egg', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Egg') OR slug = 'EGG');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'FRESH_CITRUS', 'Fresh Citrus', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fresh Citrus') OR slug = 'FRESH_CITRUS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'FRESH_HERBS', 'Fresh Herbs', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fresh Herbs') OR slug = 'FRESH_HERBS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'FRUIT_MIX', 'Fruit Mix', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruit Mix') OR slug = 'FRUIT_MIX');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'FRUITS_GREENS', 'Fruits & Greens', 'KITCHEN'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruits & Greens') OR slug = 'FRUITS_GREENS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'GARNISH', 'Garnish', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Garnish') OR slug = 'GARNISH');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'HOUSE_INFUSIONS', 'House Infusions', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('House Infusions') OR slug = 'HOUSE_INFUSIONS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'ITALIAN_LIQUEUR', 'Italian Liqueur', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Italian Liqueur') OR slug = 'ITALIAN_LIQUEUR');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'JUICE', 'Juice', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Juice') OR slug = 'JUICE');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'KITCHEN_PANTRY', 'Kitchen & Pantry', 'KITCHEN'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') OR slug = 'KITCHEN_PANTRY');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'MEAT_COLD_CUTS', 'Meat & Cold Cuts', 'KITCHEN'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Meat & Cold Cuts') OR slug = 'MEAT_COLD_CUTS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'MILK', 'Milk', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Milk') OR slug = 'MILK');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'MIXERS_SODAS', 'Mixers / Sodas', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Mixers / Sodas') OR slug = 'MIXERS_SODAS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'MIXERS_AND_WATER', 'Mixers And Water', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Mixers And Water') OR slug = 'MIXERS_AND_WATER');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'NON_ALCOHOLIC_BEVERAGES', 'Non alcoholic Beverages', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Non alcoholic Beverages') OR slug = 'NON_ALCOHOLIC_BEVERAGES');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'OTHER_BAR_INGREDIENTS', 'Other Bar Ingredients', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Other Bar Ingredients') OR slug = 'OTHER_BAR_INGREDIENTS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'PIZZA_INGREDIENTS_TOPPINGS', 'Pizza Ingredients & Toppings', 'KITCHEN'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Pizza Ingredients & Toppings') OR slug = 'PIZZA_INGREDIENTS_TOPPINGS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'RED_WINE_MERLOT', 'Red Wine - Merlot', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Red Wine - Merlot') OR slug = 'RED_WINE_MERLOT');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'ROSE_APERITIF', 'Rose Aperitif', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Rose Aperitif') OR slug = 'ROSE_APERITIF');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'SAUCE', 'Sauce', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Sauce') OR slug = 'SAUCE');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'SODA', 'Soda', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Soda') OR slug = 'SODA');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'SODA_WATER', 'Soda Water', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Soda Water') OR slug = 'SODA_WATER');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'SPECIAL_POWDERS', 'Special Powders', 'CAFE'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Special Powders') OR slug = 'SPECIAL_POWDERS');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'SPIRITS_LIQUOR', 'Spirits & Liquor', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') OR slug = 'SPIRITS_LIQUOR');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'STEVIA', 'Stevia', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Stevia') OR slug = 'STEVIA');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'SYRUP', 'Syrup', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Syrup') OR slug = 'SYRUP');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'TEA', 'Tea', 'CAFE'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Tea') OR slug = 'TEA');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'VEGETABLES', 'Vegetables', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Vegetables') OR slug = 'VEGETABLES');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'WHITE_WINE_CHARDONNAY', 'White Wine - Chardonnay', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('White Wine - Chardonnay') OR slug = 'WHITE_WINE_CHARDONNAY');
INSERT INTO public.inventory_categories (slug, name, department)
SELECT 'WINES_AND_APERITIFS', 'Wines And Aperitifs', 'BAR'::public.inventory_department
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_categories WHERE LOWER(name) = LOWER('Wines And Aperitifs') OR slug = 'WINES_AND_APERITIFS');

-- 3. Remove legacy non-Excel items (only if unreferenced by recipes/movements)
DELETE FROM public.inventory_items ii
WHERE LOWER(ii.name) NOT IN (LOWER('All Purpose Flour'), LOWER('Baking Soda - Hammerhead'), LOWER('Bread Flour'), LOWER('Brown Sugar - Hearty'), LOWER('Chia Seeds'), LOWER('Garbanzos / Chick Pea - Jolly'), LOWER('Pizza Flour'), LOWER('Rice / Bigas'), LOWER('White Sugar - Hearty'), LOWER('Aloe Vera Juice'), LOWER('Caramel - Monin'), LOWER('Elderflower (Syrup) - Monin'), LOWER('Fruitmix, Strawberry - Monin'), LOWER('Lychee Fruit Mix - Monin'), LOWER('Monin Dark Chocolate'), LOWER('Passion Fruit Juice - Locally'), LOWER('Pineapple Juice - Del Monte'), LOWER('Pomelo Grapefruit (Smart C+) - Oishi'), LOWER('Lemon (Smart C+) - Oishi'), LOWER('Rose (Syrup) - Monin'), LOWER('Strawberry Fruit Mix - Monin'), LOWER('Syrup, Vanilla - Monin'), LOWER('Vanilla Syrup'), LOWER('Dehydrated Lemon'), LOWER('Dehydrated Orange'), LOWER('Dried Hibiscus'), LOWER('Dried Rosebud'), LOWER('Gruyere (block)'), LOWER('Milk (Fresh full cream milk) - Farm Fresh'), LOWER('Mozzarella (block) - Arla'), LOWER('Parmesan (block)'), LOWER('Pecorino (block)'), LOWER('Whipping Cream (Excellence) - Elle & vire'), LOWER('Beef'), LOWER('Chicken'), LOWER('Hungarian Sausages'), LOWER('Pork'), LOWER('Wienerli Sausages'), LOWER('Pizza Dough'), LOWER('Pizza Topping (block 2.3 kilos) - Emborg'), LOWER('Shiitake Mushroom - Luzon Farms'), LOWER('Black Pepper'), LOWER('Cheese Powder (30 grams } hers and spices) - SureBuy'), LOWER('Garlic Bits - Cocochabel'), LOWER('Iodized Salt'), LOWER('Italian Seasoning (15g) - McCormick'), LOWER('Magic Sarap'), LOWER('Mustard'), LOWER('Pepper'), LOWER('Pizza Seasoning (18g) - McCormick'), LOWER('Rock Salt'), LOWER('Soy Sauce (Filipino-style)'), LOWER('Thickener'), LOWER('Knorr Cubes – Beef'), LOWER('Knorr Cubes – Chicken'), LOWER('Knorr Cubes – Pork'), LOWER('Pepperoncini (90g) - Gourmet Farms'), LOWER('Tomato Crushed (in can) - Dona Elena'), LOWER('Tomato Crushed (800g Whole Peeled Tomato) - MERYSA'), LOWER('Tomato Paste'), LOWER('Marketplace (Heartmate) - Jolly'), LOWER('Extra Virgin Olive Oil - Dona Elena'), LOWER('Pomace Olive Oil'), LOWER('Pure Olive Oil'), LOWER('Truffle Oil'), LOWER('Cucumber (fresh)'), LOWER('Lemon (fresh)'), LOWER('Orange (fresh)'), LOWER('Pandan (fresh)'), LOWER('Sweet Basil Leaves (fresh)'), LOWER('Methyl Cellulose'), LOWER('Xantahn Gum'), LOWER('Espresso Beans (Vietman and Brazil) - Pocket Rockets'), LOWER('Soda Water - Schweppes'), LOWER('Tonic Water - Schweppes'), LOWER('Tonic Water - Fever Tree'), LOWER('1800 Blanco Teqiula - 1800.0'), LOWER('Amaretto - Monin'), LOWER('Amaretto - Orchid'), LOWER('Angostra Bitters'), LOWER('Angostura Bitters'), LOWER('Bacardi White Rum'), LOWER('Bitter - Campari'), LOWER('Tequila - Cazadores Tequila Reposado'), LOWER('Coconut Rum - Orchid'), LOWER('Dark Rum - Very Old Captain'), LOWER('Gin - Zafiro'), LOWER('Jim Beam Bourbon'), LOWER('Johnnie Walker (Black Label)'), LOWER('Maker''s Mark Bourbon'), LOWER('Calamansi Liqueur - Manille'), LOWER('Martini Rosso Vermouth'), LOWER('Triple Sec Liquer - Orchid'), LOWER('Absolut Vodka (stacy''s)'), LOWER('Acid Adjusted Smart C'), LOWER('Aperol'), LOWER('Ginger Ale - Canada Dry'), LOWER('Lemon Lime (Sparkling) - Bundaberg'), LOWER('Coke Regular (Regular size) - Coca-cola'), LOWER('Coke Regular (mini size) - Coca-cola'), LOWER('Coke Zero (Regular size)'), LOWER('Coke Regular (mini size)'), LOWER('Del Monte Pineapple Juice'), LOWER('Farm Fresh Milk'), LOWER('Hibiscus-Infused Tequila'), LOWER('Johnny Walker Black Label'), LOWER('Le Minerale'), LOWER('Martini Rossi Vermouth'), LOWER('Moët & Chandon'), LOWER('Orchid Coconut Rum'), LOWER('Orchid Triple Sec'), LOWER('Beer (Pale Pilsen) - San Miguel'), LOWER('Beer (San Mig Light) - San Miguel'), LOWER('Schweppes Soda Water'), LOWER('Sprite - Coca-Cola'), LOWER('Wilkins Pure'), LOWER('Tequila (1800 Blanco) - 1800.0'), LOWER('Tequila (Reposado) - Cazadores'), LOWER('Amaretto - Lazzaroni'), LOWER('Rum (White) - Bacardi'), LOWER('Rum (Dark) - Very Old Captain'), LOWER('Rum (Spiced) - Sailor Jerry'), LOWER('Bourbon - Jim Beam'), LOWER('Whiskey - Maker''s Mark'), LOWER('Whiskey - Jameson'), LOWER('Whiskey (Black Label) - Johnnie Walker'), LOWER('Whiskey (12 Years) - Glenfidich'), LOWER('Whiskey (12 Years) - Maccalan'), LOWER('Gin - Sip Smith'), LOWER('Gin - Nordes'), LOWER('Gin (Con Limone) - Malfy'), LOWER('Gin (Gin Rosa) - Malfy'), LOWER('Gin (Classic) - Zafiro'), LOWER('Absolut Vodka'), LOWER('Italian Aperitif - Aperol'), LOWER('Vermouth (Rosso; Sweet Red) - Martini'), LOWER('Vermouth (Rosso; Sweet Red) - Gancia'), LOWER('Vermouth (Blanco) - Gancia'), LOWER('White Wine (Bordeaux; France; Old World) - Chateau Haut Pasquet'), LOWER('White Wine - Sauvignon Blanc (South Africa; New World) - Craggy Range'), LOWER('Red Wine (South Africa; New World) - Craggy Range'), LOWER('Red Wine - Sangiovese (Old World) - Fantini'), LOWER('Sparkling Wine (Bellini; Ready to drink cocktail) - Cipriani'), LOWER('Italian Liqueur (Red Bitter) - Campari'), LOWER('Bottled Water - Le Minerale'), LOWER('Bottled Water - Wilkins Pure'), LOWER('Lemon Lime & Bitters (Sparkling) - Bundaberg'), LOWER('Coke Zero (Regular size) - Coca-cola'), LOWER('Salted Caramel'), LOWER('White Chocolate'), LOWER('Pure Cane Sugar'), LOWER('Vanilla - Monin'), LOWER('Lychee - Monin'), LOWER('Strawberry - Monin'), LOWER('Dark Chocolate - Monin'), LOWER('Pink Salt'))
  AND NOT EXISTS (SELECT 1 FROM public.product_ingredients pi WHERE pi.inventory_item_id = ii.id)
  AND NOT EXISTS (SELECT 1 FROM public.stock_movements sm WHERE sm.inventory_item_id = ii.id)
  AND NOT EXISTS (SELECT 1 FROM public.product_variant_option_ingredients pvoi WHERE pvoi.inventory_item_id = ii.id)
  AND NOT EXISTS (SELECT 1 FROM public.product_modifiers pm WHERE pm.inventory_item_id = ii.id)
  AND NOT EXISTS (SELECT 1 FROM public.waste_logs wl WHERE wl.inventory_item_id = ii.id)
  AND NOT EXISTS (SELECT 1 FROM public.stocktake_items si WHERE si.inventory_item_id = ii.id);

-- 4. Upsert all Excel Source-of-Truth items

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-61650A', 'All Purpose Flour', 'All Purpose Flour', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 1000.0, 1.0,
  110.0, 98.2143, 0.0982, 110.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('All Purpose Flour'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-61650A',
  item_name = 'All Purpose Flour',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 110.0,
  purchase_price_net_vat = 98.2143,
  unit_cost = 0.0982,
  last_purchase_cost = 110.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('All Purpose Flour');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-F00ACD', 'Baking Soda - Hammerhead', 'Baking Soda', NULL, 'Hammerhead',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 330.0, 1.0,
  85.0, 75.8929, 0.23, 85.0,
  660.0, 330.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Baking Soda - Hammerhead'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-F00ACD',
  item_name = 'Baking Soda',
  description = NULL,
  brand = 'Hammerhead',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 330.0,
  yield_percent = 1.0,
  purchase_price_gross = 85.0,
  purchase_price_net_vat = 75.8929,
  unit_cost = 0.23,
  last_purchase_cost = 85.0,
  min_alert_level = 330.0,
  current_stock = GREATEST(current_stock, 660.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Baking Soda - Hammerhead');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-11F0BE', 'Bread Flour', 'Bread Flour', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 1000.0, 1.0,
  110.0, 98.2143, 0.0982, 110.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Bread Flour'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-11F0BE',
  item_name = 'Bread Flour',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 110.0,
  purchase_price_net_vat = 98.2143,
  unit_cost = 0.0982,
  last_purchase_cost = 110.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Bread Flour');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-D40A49', 'Brown Sugar - Hearty', 'Brown Sugar', NULL, 'Hearty',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 1000.0, 1.0,
  110.0, 98.2143, 0.0982, 110.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Brown Sugar - Hearty'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-D40A49',
  item_name = 'Brown Sugar',
  description = NULL,
  brand = 'Hearty',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 110.0,
  purchase_price_net_vat = 98.2143,
  unit_cost = 0.0982,
  last_purchase_cost = 110.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Brown Sugar - Hearty');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-C41BBF', 'Chia Seeds', 'Chia Seeds', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 250.0, 1.0,
  145.0, 129.4643, 0.5179, 145.0,
  500.0, 250.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Chia Seeds'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-C41BBF',
  item_name = 'Chia Seeds',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 250.0,
  yield_percent = 1.0,
  purchase_price_gross = 145.0,
  purchase_price_net_vat = 129.4643,
  unit_cost = 0.5179,
  last_purchase_cost = 145.0,
  min_alert_level = 250.0,
  current_stock = GREATEST(current_stock, 500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Chia Seeds');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-C07D78', 'Garbanzos / Chick Pea - Jolly', 'Garbanzos / Chick Pea', NULL, 'Jolly',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Garbanzos / Chick Pea - Jolly'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-C07D78',
  item_name = 'Garbanzos / Chick Pea',
  description = NULL,
  brand = 'Jolly',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Garbanzos / Chick Pea - Jolly');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-18685E', 'Pizza Flour', 'Pizza Flour', NULL, NULL,
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 1000.0, 1.0,
  110.0, 98.2143, 0.0982, 110.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pizza Flour'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-18685E',
  item_name = 'Pizza Flour',
  description = NULL,
  brand = NULL,
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 110.0,
  purchase_price_net_vat = 98.2143,
  unit_cost = 0.0982,
  last_purchase_cost = 110.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Pizza Flour');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-65087C', 'Rice / Bigas', 'Rice / Bigas', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 1000.0, 1.0,
  110.0, 98.2143, 0.0982, 110.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Rice / Bigas'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-65087C',
  item_name = 'Rice / Bigas',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 110.0,
  purchase_price_net_vat = 98.2143,
  unit_cost = 0.0982,
  last_purchase_cost = 110.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Rice / Bigas');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-D75E9E', 'White Sugar - Hearty', 'White Sugar', NULL, 'Hearty',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 1000.0, 1.0,
  81.0, 72.3214, 0.0723, 81.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('White Sugar - Hearty'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-D75E9E',
  item_name = 'White Sugar',
  description = NULL,
  brand = 'Hearty',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Baking & Dry Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 81.0,
  purchase_price_net_vat = 72.3214,
  unit_cost = 0.0723,
  last_purchase_cost = 81.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('White Sugar - Hearty');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-42E702', 'Aloe Vera Juice', 'Aloe Vera Juice', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 700.0, 1.0,
  650.0, 580.3571, 0.8291, 650.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Aloe Vera Juice'));

UPDATE public.inventory_items
SET
  sku = 'BAR-42E702',
  item_name = 'Aloe Vera Juice',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 650.0,
  purchase_price_net_vat = 580.3571,
  unit_cost = 0.8291,
  last_purchase_cost = 650.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Aloe Vera Juice');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-EBFE5C', 'Caramel - Monin', 'Caramel', NULL, 'Monin',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 700.0, 0.95,
  650.0, 580.3571, 0.8727, 650.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Caramel - Monin'));

UPDATE public.inventory_items
SET
  sku = 'BAR-EBFE5C',
  item_name = 'Caramel',
  description = NULL,
  brand = 'Monin',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 700.0,
  yield_percent = 0.95,
  purchase_price_gross = 650.0,
  purchase_price_net_vat = 580.3571,
  unit_cost = 0.8727,
  last_purchase_cost = 650.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Caramel - Monin');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-9FE2AF', 'Elderflower (Syrup) - Monin', 'Elderflower', 'Syrup', 'Monin',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 700.0, 0.98,
  683.0, 609.8214, 0.9956, 683.0,
  1400.0, 700.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Elderflower (Syrup) - Monin'));

UPDATE public.inventory_items
SET
  sku = 'BAR-9FE2AF',
  item_name = 'Elderflower',
  description = 'Syrup',
  brand = 'Monin',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 0.98,
  purchase_price_gross = 683.0,
  purchase_price_net_vat = 609.8214,
  unit_cost = 0.9956,
  last_purchase_cost = 683.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Elderflower (Syrup) - Monin');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-38E973', 'Fruitmix, Strawberry - Monin', 'Fruitmix, Strawberry', NULL, 'Monin',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 1000.0, 0.95,
  1151.0, 1027.6786, 1.2116, 1151.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Fruitmix, Strawberry - Monin'));

UPDATE public.inventory_items
SET
  sku = 'BAR-38E973',
  item_name = 'Fruitmix, Strawberry',
  description = NULL,
  brand = 'Monin',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 0.95,
  purchase_price_gross = 1151.0,
  purchase_price_net_vat = 1027.6786,
  unit_cost = 1.2116,
  last_purchase_cost = 1151.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Fruitmix, Strawberry - Monin');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-ADE5AF', 'Lychee Fruit Mix - Monin', 'Lychee Fruit Mix', NULL, 'Monin',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 1000.0, 0.95,
  1151.0, 1027.6786, 1.2116, 1151.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Lychee Fruit Mix - Monin'));

UPDATE public.inventory_items
SET
  sku = 'BAR-ADE5AF',
  item_name = 'Lychee Fruit Mix',
  description = NULL,
  brand = 'Monin',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 0.95,
  purchase_price_gross = 1151.0,
  purchase_price_net_vat = 1027.6786,
  unit_cost = 1.2116,
  last_purchase_cost = 1151.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Lychee Fruit Mix - Monin');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-27A022', 'Monin Dark Chocolate', 'Monin Dark Chocolate', NULL, 'Monin',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 700.0, 1.0,
  650.0, 580.3571, 0.8291, 650.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Monin Dark Chocolate'));

UPDATE public.inventory_items
SET
  sku = 'BAR-27A022',
  item_name = 'Monin Dark Chocolate',
  description = NULL,
  brand = 'Monin',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 650.0,
  purchase_price_net_vat = 580.3571,
  unit_cost = 0.8291,
  last_purchase_cost = 650.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Monin Dark Chocolate');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-52C324', 'Passion Fruit Juice - Locally', 'Passion Fruit Juice', NULL, 'Locally',
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 1000.0, 1.0,
  142.0, 126.7857, 0.1268, 142.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Passion Fruit Juice - Locally'));

UPDATE public.inventory_items
SET
  sku = 'BAR-52C324',
  item_name = 'Passion Fruit Juice',
  description = NULL,
  brand = 'Locally',
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 142.0,
  purchase_price_net_vat = 126.7857,
  unit_cost = 0.1268,
  last_purchase_cost = 142.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Passion Fruit Juice - Locally');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-AA42B1', 'Pineapple Juice - Del Monte', 'Pineapple Juice', NULL, 'Del Monte',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.97,
  650.0, 580.3571, 0.5983, 650.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pineapple Juice - Del Monte'));

UPDATE public.inventory_items
SET
  sku = 'BAR-AA42B1',
  item_name = 'Pineapple Juice',
  description = NULL,
  brand = 'Del Monte',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.97,
  purchase_price_gross = 650.0,
  purchase_price_net_vat = 580.3571,
  unit_cost = 0.5983,
  last_purchase_cost = 650.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Pineapple Juice - Del Monte');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-333E62', 'Pomelo Grapefruit (Smart C+) - Oishi', 'Pomelo Grapefruit', 'Smart C+', 'Oishi',
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.98,
  59.15, 52.8125, 0.0604, 59.15,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pomelo Grapefruit (Smart C+) - Oishi'));

UPDATE public.inventory_items
SET
  sku = 'BAR-333E62',
  item_name = 'Pomelo Grapefruit',
  description = 'Smart C+',
  brand = 'Oishi',
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.98,
  purchase_price_gross = 59.15,
  purchase_price_net_vat = 52.8125,
  unit_cost = 0.0604,
  last_purchase_cost = 59.15,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Pomelo Grapefruit (Smart C+) - Oishi');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-9C7790', 'Lemon (Smart C+) - Oishi', 'Lemon', 'Smart C+', 'Oishi',
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.98,
  59.15, 52.8125, 0.0604, 59.15,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Lemon (Smart C+) - Oishi'));

UPDATE public.inventory_items
SET
  sku = 'BAR-9C7790',
  item_name = 'Lemon',
  description = 'Smart C+',
  brand = 'Oishi',
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.98,
  purchase_price_gross = 59.15,
  purchase_price_net_vat = 52.8125,
  unit_cost = 0.0604,
  last_purchase_cost = 59.15,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Lemon (Smart C+) - Oishi');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-D95A03', 'Rose (Syrup) - Monin', 'Rose', 'Syrup', 'Monin',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 700.0, 0.98,
  683.0, 609.8214, 0.9956, 683.0,
  1400.0, 700.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Rose (Syrup) - Monin'));

UPDATE public.inventory_items
SET
  sku = 'BAR-D95A03',
  item_name = 'Rose',
  description = 'Syrup',
  brand = 'Monin',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 0.98,
  purchase_price_gross = 683.0,
  purchase_price_net_vat = 609.8214,
  unit_cost = 0.9956,
  last_purchase_cost = 683.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Rose (Syrup) - Monin');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-912904', 'Strawberry Fruit Mix - Monin', 'Strawberry Fruit Mix', NULL, 'Monin',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 700.0, 1.0,
  650.0, 580.3571, 0.8291, 650.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Strawberry Fruit Mix - Monin'));

UPDATE public.inventory_items
SET
  sku = 'BAR-912904',
  item_name = 'Strawberry Fruit Mix',
  description = NULL,
  brand = 'Monin',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 650.0,
  purchase_price_net_vat = 580.3571,
  unit_cost = 0.8291,
  last_purchase_cost = 650.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Strawberry Fruit Mix - Monin');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-BB702F', 'Syrup, Vanilla - Monin', 'Syrup, Vanilla', NULL, 'Monin',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.95,
  854.0, 762.5, 0.8989, 854.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Syrup, Vanilla - Monin'));

UPDATE public.inventory_items
SET
  sku = 'BAR-BB702F',
  item_name = 'Syrup, Vanilla',
  description = NULL,
  brand = 'Monin',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.95,
  purchase_price_gross = 854.0,
  purchase_price_net_vat = 762.5,
  unit_cost = 0.8989,
  last_purchase_cost = 854.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Syrup, Vanilla - Monin');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-EB8E77', 'Vanilla Syrup', 'Vanilla Syrup', NULL, NULL,
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 700.0, 1.0,
  650.0, 580.3571, 0.8291, 650.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Vanilla Syrup'));

UPDATE public.inventory_items
SET
  sku = 'BAR-EB8E77',
  item_name = 'Vanilla Syrup',
  description = NULL,
  brand = NULL,
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Beverage Syrups & Mixers') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 650.0,
  purchase_price_net_vat = 580.3571,
  unit_cost = 0.8291,
  last_purchase_cost = 650.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Vanilla Syrup');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-5F50A7', 'Dehydrated Lemon', 'Dehydrated Lemon', NULL, NULL,
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'PRODUCE'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Garnish') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 100.0, 1.0,
  229.0, 204.4643, 2.29, 229.0,
  200.0, 100.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Dehydrated Lemon'));

UPDATE public.inventory_items
SET
  sku = 'BAR-5F50A7',
  item_name = 'Dehydrated Lemon',
  description = NULL,
  brand = NULL,
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'PRODUCE'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Garnish') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 100.0,
  yield_percent = 1.0,
  purchase_price_gross = 229.0,
  purchase_price_net_vat = 204.4643,
  unit_cost = 2.29,
  last_purchase_cost = 229.0,
  min_alert_level = 100.0,
  current_stock = GREATEST(current_stock, 200.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Dehydrated Lemon');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-010E3A', 'Dehydrated Orange', 'Dehydrated Orange', NULL, NULL,
  'Shoppee - Blends and Brews',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Shoppee - Blends and Brews') LIMIT 1),
  'PRODUCE'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Garnish') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 100.0, 1.0,
  183.0, 163.3929, 1.83, 183.0,
  200.0, 100.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Dehydrated Orange'));

UPDATE public.inventory_items
SET
  sku = 'BAR-010E3A',
  item_name = 'Dehydrated Orange',
  description = NULL,
  brand = NULL,
  supplier_name = 'Shoppee - Blends and Brews',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Shoppee - Blends and Brews') LIMIT 1), supplier_id),
  category = 'PRODUCE'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Garnish') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 100.0,
  yield_percent = 1.0,
  purchase_price_gross = 183.0,
  purchase_price_net_vat = 163.3929,
  unit_cost = 1.83,
  last_purchase_cost = 183.0,
  min_alert_level = 100.0,
  current_stock = GREATEST(current_stock, 200.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Dehydrated Orange');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-FBBEF5', 'Dried Hibiscus', 'Dried Hibiscus', NULL, NULL,
  'Shoppee - The Healthy Basket',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Shoppee - The Healthy Basket') LIMIT 1),
  'PRODUCE'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Garnish') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  596.0, 596.0, 1.192, 596.0,
  1000.0, 500.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Dried Hibiscus'));

UPDATE public.inventory_items
SET
  sku = 'BAR-FBBEF5',
  item_name = 'Dried Hibiscus',
  description = NULL,
  brand = NULL,
  supplier_name = 'Shoppee - The Healthy Basket',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Shoppee - The Healthy Basket') LIMIT 1), supplier_id),
  category = 'PRODUCE'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Garnish') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 596.0,
  purchase_price_net_vat = 596.0,
  unit_cost = 1.192,
  last_purchase_cost = 596.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Dried Hibiscus');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-0C226E', 'Dried Rosebud', 'Dried Rosebud', NULL, NULL,
  'Shoppee - Blends and Brews',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Shoppee - Blends and Brews') LIMIT 1),
  'PRODUCE'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Garnish') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 100.0, 1.0,
  309.0, 275.8929, 3.09, 309.0,
  200.0, 100.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Dried Rosebud'));

UPDATE public.inventory_items
SET
  sku = 'BAR-0C226E',
  item_name = 'Dried Rosebud',
  description = NULL,
  brand = NULL,
  supplier_name = 'Shoppee - Blends and Brews',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Shoppee - Blends and Brews') LIMIT 1), supplier_id),
  category = 'PRODUCE'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Garnish') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 100.0,
  yield_percent = 1.0,
  purchase_price_gross = 309.0,
  purchase_price_net_vat = 275.8929,
  unit_cost = 3.09,
  last_purchase_cost = 309.0,
  min_alert_level = 100.0,
  current_stock = GREATEST(current_stock, 200.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Dried Rosebud');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-DC62BF', 'Gruyere (block)', 'Gruyere', 'block', NULL,
  'Santis',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Santis') LIMIT 1),
  'DAIRY_PLANT'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cheese & Dairy') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 1000.0, 0.97,
  3000.0, 2678.5714, 3.0928, 3000.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Gruyere (block)'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-DC62BF',
  item_name = 'Gruyere',
  description = 'block',
  brand = NULL,
  supplier_name = 'Santis',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Santis') LIMIT 1), supplier_id),
  category = 'DAIRY_PLANT'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cheese & Dairy') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 0.97,
  purchase_price_gross = 3000.0,
  purchase_price_net_vat = 2678.5714,
  unit_cost = 3.0928,
  last_purchase_cost = 3000.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Gruyere (block)');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-C41ECE', 'Milk (Fresh full cream milk) - Farm Fresh', 'Milk', 'Fresh full cream milk', 'Farm Fresh',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DAIRY_PLANT'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cheese & Dairy') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.95,
  195.0, 174.1071, 0.2053, 195.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Milk (Fresh full cream milk) - Farm Fresh'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-C41ECE',
  item_name = 'Milk',
  description = 'Fresh full cream milk',
  brand = 'Farm Fresh',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DAIRY_PLANT'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cheese & Dairy') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.95,
  purchase_price_gross = 195.0,
  purchase_price_net_vat = 174.1071,
  unit_cost = 0.2053,
  last_purchase_cost = 195.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Milk (Fresh full cream milk) - Farm Fresh');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-9CA9FC', 'Mozzarella (block) - Arla', 'Mozzarella', 'block', 'Arla',
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'DAIRY_PLANT'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cheese & Dairy') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 1000.0, 0.97,
  1300.0, 1160.7143, 1.3402, 1300.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Mozzarella (block) - Arla'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-9CA9FC',
  item_name = 'Mozzarella',
  description = 'block',
  brand = 'Arla',
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'DAIRY_PLANT'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cheese & Dairy') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 0.97,
  purchase_price_gross = 1300.0,
  purchase_price_net_vat = 1160.7143,
  unit_cost = 1.3402,
  last_purchase_cost = 1300.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Mozzarella (block) - Arla');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-6B1046', 'Parmesan (block)', 'Parmesan', 'block', NULL,
  'Santis',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Santis') LIMIT 1),
  'DAIRY_PLANT'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cheese & Dairy') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 1000.0, 0.97,
  2200.0, 1964.2857, 2.268, 2200.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Parmesan (block)'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-6B1046',
  item_name = 'Parmesan',
  description = 'block',
  brand = NULL,
  supplier_name = 'Santis',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Santis') LIMIT 1), supplier_id),
  category = 'DAIRY_PLANT'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cheese & Dairy') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 0.97,
  purchase_price_gross = 2200.0,
  purchase_price_net_vat = 1964.2857,
  unit_cost = 2.268,
  last_purchase_cost = 2200.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Parmesan (block)');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-04A408', 'Pecorino (block)', 'Pecorino', 'block', NULL,
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'DAIRY_PLANT'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cheese & Dairy') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 1000.0, 0.97,
  2500.0, 2232.1429, 2.5773, 2500.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pecorino (block)'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-04A408',
  item_name = 'Pecorino',
  description = 'block',
  brand = NULL,
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'DAIRY_PLANT'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cheese & Dairy') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 0.97,
  purchase_price_gross = 2500.0,
  purchase_price_net_vat = 2232.1429,
  unit_cost = 2.5773,
  last_purchase_cost = 2500.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Pecorino (block)');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-3FA740', 'Whipping Cream (Excellence) - Elle & vire', 'Whipping Cream', 'Excellence', 'Elle & vire',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DAIRY_PLANT'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cheese & Dairy') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.9,
  629.0, 561.6071, 0.6989, 629.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Whipping Cream (Excellence) - Elle & vire'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-3FA740',
  item_name = 'Whipping Cream',
  description = 'Excellence',
  brand = 'Elle & vire',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DAIRY_PLANT'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cheese & Dairy') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.9,
  purchase_price_gross = 629.0,
  purchase_price_net_vat = 561.6071,
  unit_cost = 0.6989,
  last_purchase_cost = 629.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Whipping Cream (Excellence) - Elle & vire');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-349029', 'Beef', 'Beef', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'KITCHEN_MEAT'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Meat & Cold Cuts') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  420.0, 375.0, 0.75, 420.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Beef'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-349029',
  item_name = 'Beef',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'KITCHEN_MEAT'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Meat & Cold Cuts') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 420.0,
  purchase_price_net_vat = 375.0,
  unit_cost = 0.75,
  last_purchase_cost = 420.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Beef');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-742929', 'Chicken', 'Chicken', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'KITCHEN_MEAT'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Meat & Cold Cuts') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  420.0, 375.0, 0.75, 420.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Chicken'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-742929',
  item_name = 'Chicken',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'KITCHEN_MEAT'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Meat & Cold Cuts') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 420.0,
  purchase_price_net_vat = 375.0,
  unit_cost = 0.75,
  last_purchase_cost = 420.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Chicken');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-342C1D', 'Hungarian Sausages', 'Hungarian Sausages', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'KITCHEN_MEAT'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Meat & Cold Cuts') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  420.0, 375.0, 0.75, 420.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Hungarian Sausages'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-342C1D',
  item_name = 'Hungarian Sausages',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'KITCHEN_MEAT'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Meat & Cold Cuts') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 420.0,
  purchase_price_net_vat = 375.0,
  unit_cost = 0.75,
  last_purchase_cost = 420.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Hungarian Sausages');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-09964D', 'Pork', 'Pork', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'KITCHEN_MEAT'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Meat & Cold Cuts') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  420.0, 375.0, 0.75, 420.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pork'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-09964D',
  item_name = 'Pork',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'KITCHEN_MEAT'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Meat & Cold Cuts') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 420.0,
  purchase_price_net_vat = 375.0,
  unit_cost = 0.75,
  last_purchase_cost = 420.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Pork');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-1609DE', 'Wienerli Sausages', 'Wienerli Sausages', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'KITCHEN_MEAT'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Meat & Cold Cuts') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  420.0, 375.0, 0.75, 420.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Wienerli Sausages'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-1609DE',
  item_name = 'Wienerli Sausages',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'KITCHEN_MEAT'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Meat & Cold Cuts') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 420.0,
  purchase_price_net_vat = 375.0,
  unit_cost = 0.75,
  last_purchase_cost = 420.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Wienerli Sausages');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-A54BF8', 'Pizza Dough', 'Pizza Dough', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Pizza Ingredients & Toppings') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  165.0, 147.3214, 0.2946, 165.0,
  1000.0, 500.0, '[ESTIMATED] Standard pack weight — verify on delivery'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pizza Dough'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-A54BF8',
  item_name = 'Pizza Dough',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Pizza Ingredients & Toppings') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 165.0,
  purchase_price_net_vat = 147.3214,
  unit_cost = 0.2946,
  last_purchase_cost = 165.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] Standard pack weight — verify on delivery', grocery_note)
WHERE LOWER(name) = LOWER('Pizza Dough');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-0DB9EA', 'Pizza Topping (block 2.3 kilos) - Emborg', 'Pizza Topping', 'block 2.3 kilos', 'Emborg',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Pizza Ingredients & Toppings') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 2300.0, 0.95,
  1200.0, 1071.4286, 0.5492, 1200.0,
  4600.0, 2300.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pizza Topping (block 2.3 kilos) - Emborg'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-0DB9EA',
  item_name = 'Pizza Topping',
  description = 'block 2.3 kilos',
  brand = 'Emborg',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Pizza Ingredients & Toppings') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 2300.0,
  yield_percent = 0.95,
  purchase_price_gross = 1200.0,
  purchase_price_net_vat = 1071.4286,
  unit_cost = 0.5492,
  last_purchase_cost = 1200.0,
  min_alert_level = 2300.0,
  current_stock = GREATEST(current_stock, 4600.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Pizza Topping (block 2.3 kilos) - Emborg');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-0F17DE', 'Shiitake Mushroom - Luzon Farms', 'Shiitake Mushroom', NULL, 'Luzon Farms',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Pizza Ingredients & Toppings') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Shiitake Mushroom - Luzon Farms'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-0F17DE',
  item_name = 'Shiitake Mushroom',
  description = NULL,
  brand = 'Luzon Farms',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Pizza Ingredients & Toppings') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Shiitake Mushroom - Luzon Farms');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-C097A3', 'Black Pepper', 'Black Pepper', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 250.0, 1.0,
  145.0, 129.4643, 0.5179, 145.0,
  500.0, 250.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Black Pepper'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-C097A3',
  item_name = 'Black Pepper',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 250.0,
  yield_percent = 1.0,
  purchase_price_gross = 145.0,
  purchase_price_net_vat = 129.4643,
  unit_cost = 0.5179,
  last_purchase_cost = 145.0,
  min_alert_level = 250.0,
  current_stock = GREATEST(current_stock, 500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Black Pepper');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-8CB9BB', 'Cheese Powder (30 grams } hers and spices) - SureBuy', 'Cheese Powder', '30 grams } hers and spices', 'SureBuy',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 250.0, 1.0,
  145.0, 129.4643, 0.5179, 145.0,
  500.0, 250.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Cheese Powder (30 grams } hers and spices) - SureBuy'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-8CB9BB',
  item_name = 'Cheese Powder',
  description = '30 grams } hers and spices',
  brand = 'SureBuy',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 250.0,
  yield_percent = 1.0,
  purchase_price_gross = 145.0,
  purchase_price_net_vat = 129.4643,
  unit_cost = 0.5179,
  last_purchase_cost = 145.0,
  min_alert_level = 250.0,
  current_stock = GREATEST(current_stock, 500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Cheese Powder (30 grams } hers and spices) - SureBuy');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-FA4CB2', 'Garlic Bits - Cocochabel', 'Garlic Bits', NULL, 'Cocochabel',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Garlic Bits - Cocochabel'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-FA4CB2',
  item_name = 'Garlic Bits',
  description = NULL,
  brand = 'Cocochabel',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Garlic Bits - Cocochabel');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-6776E3', 'Iodized Salt', 'Iodized Salt', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 250.0, 1.0,
  145.0, 129.4643, 0.5179, 145.0,
  500.0, 250.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Iodized Salt'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-6776E3',
  item_name = 'Iodized Salt',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 250.0,
  yield_percent = 1.0,
  purchase_price_gross = 145.0,
  purchase_price_net_vat = 129.4643,
  unit_cost = 0.5179,
  last_purchase_cost = 145.0,
  min_alert_level = 250.0,
  current_stock = GREATEST(current_stock, 500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Iodized Salt');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-8ADBAC', 'Italian Seasoning (15g) - McCormick', 'Italian Seasoning', '15g', 'McCormick',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Italian Seasoning (15g) - McCormick'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-8ADBAC',
  item_name = 'Italian Seasoning',
  description = '15g',
  brand = 'McCormick',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Italian Seasoning (15g) - McCormick');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-73F5AC', 'Magic Sarap', 'Magic Sarap', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Magic Sarap'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-73F5AC',
  item_name = 'Magic Sarap',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Magic Sarap');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-7F3B6B', 'Mustard', 'Mustard', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Mustard'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-7F3B6B',
  item_name = 'Mustard',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Mustard');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-B3F952', 'Pepper', 'Pepper', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 250.0, 1.0,
  145.0, 129.4643, 0.5179, 145.0,
  500.0, 250.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pepper'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-B3F952',
  item_name = 'Pepper',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 250.0,
  yield_percent = 1.0,
  purchase_price_gross = 145.0,
  purchase_price_net_vat = 129.4643,
  unit_cost = 0.5179,
  last_purchase_cost = 145.0,
  min_alert_level = 250.0,
  current_stock = GREATEST(current_stock, 500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Pepper');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-5B7D92', 'Pizza Seasoning (18g) - McCormick', 'Pizza Seasoning', '18g', 'McCormick',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pizza Seasoning (18g) - McCormick'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-5B7D92',
  item_name = 'Pizza Seasoning',
  description = '18g',
  brand = 'McCormick',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Pizza Seasoning (18g) - McCormick');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-F8036F', 'Rock Salt', 'Rock Salt', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 250.0, 1.0,
  145.0, 129.4643, 0.5179, 145.0,
  500.0, 250.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Rock Salt'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-F8036F',
  item_name = 'Rock Salt',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 250.0,
  yield_percent = 1.0,
  purchase_price_gross = 145.0,
  purchase_price_net_vat = 129.4643,
  unit_cost = 0.5179,
  last_purchase_cost = 145.0,
  min_alert_level = 250.0,
  current_stock = GREATEST(current_stock, 500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Rock Salt');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-10B691', 'Soy Sauce (Filipino-style)', 'Soy Sauce (Filipino-style)', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'ml', 'pack', 1000.0, 1.0,
  165.0, 147.3214, 0.1473, 165.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Soy Sauce (Filipino-style)'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-10B691',
  item_name = 'Soy Sauce (Filipino-style)',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 165.0,
  purchase_price_net_vat = 147.3214,
  unit_cost = 0.1473,
  last_purchase_cost = 165.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Soy Sauce (Filipino-style)');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-DE148E', 'Thickener', 'Thickener', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Thickener'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-DE148E',
  item_name = 'Thickener',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Condiments & Sauces') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Thickener');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-32E88C', 'Knorr Cubes – Beef', 'Knorr Cubes – Beef', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  420.0, 375.0, 0.75, 420.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Knorr Cubes – Beef'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-32E88C',
  item_name = 'Knorr Cubes – Beef',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 420.0,
  purchase_price_net_vat = 375.0,
  unit_cost = 0.75,
  last_purchase_cost = 420.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Knorr Cubes – Beef');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-0F78FF', 'Knorr Cubes – Chicken', 'Knorr Cubes – Chicken', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  420.0, 375.0, 0.75, 420.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Knorr Cubes – Chicken'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-0F78FF',
  item_name = 'Knorr Cubes – Chicken',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 420.0,
  purchase_price_net_vat = 375.0,
  unit_cost = 0.75,
  last_purchase_cost = 420.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Knorr Cubes – Chicken');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-AAD5E4', 'Knorr Cubes – Pork', 'Knorr Cubes – Pork', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  420.0, 375.0, 0.75, 420.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Knorr Cubes – Pork'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-AAD5E4',
  item_name = 'Knorr Cubes – Pork',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 420.0,
  purchase_price_net_vat = 375.0,
  unit_cost = 0.75,
  last_purchase_cost = 420.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Knorr Cubes – Pork');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-9DFDCE', 'Pepperoncini (90g) - Gourmet Farms', 'Pepperoncini', '90g', 'Gourmet Farms',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 250.0, 1.0,
  145.0, 129.4643, 0.5179, 145.0,
  500.0, 250.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pepperoncini (90g) - Gourmet Farms'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-9DFDCE',
  item_name = 'Pepperoncini',
  description = '90g',
  brand = 'Gourmet Farms',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 250.0,
  yield_percent = 1.0,
  purchase_price_gross = 145.0,
  purchase_price_net_vat = 129.4643,
  unit_cost = 0.5179,
  last_purchase_cost = 145.0,
  min_alert_level = 250.0,
  current_stock = GREATEST(current_stock, 500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Pepperoncini (90g) - Gourmet Farms');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-20271E', 'Tomato Crushed (in can) - Dona Elena', 'Tomato Crushed', 'in can', 'Dona Elena',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 400.0, 0.98,
  79.0, 70.5357, 0.2015, 79.0,
  800.0, 400.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Tomato Crushed (in can) - Dona Elena'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-20271E',
  item_name = 'Tomato Crushed',
  description = 'in can',
  brand = 'Dona Elena',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 400.0,
  yield_percent = 0.98,
  purchase_price_gross = 79.0,
  purchase_price_net_vat = 70.5357,
  unit_cost = 0.2015,
  last_purchase_cost = 79.0,
  min_alert_level = 400.0,
  current_stock = GREATEST(current_stock, 800.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Tomato Crushed (in can) - Dona Elena');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-F8F0DD', 'Tomato Crushed (800g Whole Peeled Tomato) - MERYSA', 'Tomato Crushed', '800g Whole Peeled Tomato', 'MERYSA',
  'Shoppee',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Shoppee') LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Tomato Crushed (800g Whole Peeled Tomato) - MERYSA'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-F8F0DD',
  item_name = 'Tomato Crushed',
  description = '800g Whole Peeled Tomato',
  brand = 'MERYSA',
  supplier_name = 'Shoppee',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Shoppee') LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Tomato Crushed (800g Whole Peeled Tomato) - MERYSA');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-34081C', 'Tomato Paste', 'Tomato Paste', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Tomato Paste'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-34081C',
  item_name = 'Tomato Paste',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Canned & Processed Goods') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Tomato Paste');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-F0BF38', 'Marketplace (Heartmate) - Jolly', 'Marketplace', 'Heartmate', 'Jolly',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cooking Oils') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'ml', 'pack', 1000.0, 1.0,
  490.0, 437.5, 0.4375, 490.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Marketplace (Heartmate) - Jolly'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-F0BF38',
  item_name = 'Marketplace',
  description = 'Heartmate',
  brand = 'Jolly',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cooking Oils') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 490.0,
  purchase_price_net_vat = 437.5,
  unit_cost = 0.4375,
  last_purchase_cost = 490.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Marketplace (Heartmate) - Jolly');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-F17736', 'Extra Virgin Olive Oil - Dona Elena', 'Extra Virgin Olive Oil', NULL, 'Dona Elena',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cooking Oils') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'ml', 'pack', 700.0, 1.0,
  1750.0, 1562.5, 2.2321, 1750.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Extra Virgin Olive Oil - Dona Elena'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-F17736',
  item_name = 'Extra Virgin Olive Oil',
  description = NULL,
  brand = 'Dona Elena',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cooking Oils') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 1750.0,
  purchase_price_net_vat = 1562.5,
  unit_cost = 2.2321,
  last_purchase_cost = 1750.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Extra Virgin Olive Oil - Dona Elena');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-498B28', 'Pomace Olive Oil', 'Pomace Olive Oil', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cooking Oils') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'ml', 'pack', 1000.0, 1.0,
  490.0, 437.5, 0.4375, 490.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pomace Olive Oil'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-498B28',
  item_name = 'Pomace Olive Oil',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cooking Oils') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 490.0,
  purchase_price_net_vat = 437.5,
  unit_cost = 0.4375,
  last_purchase_cost = 490.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Pomace Olive Oil');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-AB3CB3', 'Pure Olive Oil', 'Pure Olive Oil', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cooking Oils') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'ml', 'pack', 1000.0, 1.0,
  490.0, 437.5, 0.4375, 490.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pure Olive Oil'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-AB3CB3',
  item_name = 'Pure Olive Oil',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cooking Oils') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 490.0,
  purchase_price_net_vat = 437.5,
  unit_cost = 0.4375,
  last_purchase_cost = 490.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Pure Olive Oil');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-CF241D', 'Truffle Oil', 'Truffle Oil', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cooking Oils') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'ml', 'pack', 1000.0, 1.0,
  490.0, 437.5, 0.4375, 490.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Truffle Oil'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-CF241D',
  item_name = 'Truffle Oil',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Cooking Oils') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 490.0,
  purchase_price_net_vat = 437.5,
  unit_cost = 0.4375,
  last_purchase_cost = 490.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Truffle Oil');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-187265', 'Cucumber (fresh)', 'Cucumber', 'fresh', NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'PRODUCE'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruits & Greens') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Cucumber (fresh)'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-187265',
  item_name = 'Cucumber',
  description = 'fresh',
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'PRODUCE'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruits & Greens') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Cucumber (fresh)');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-3A219D', 'Lemon (fresh)', 'Lemon', 'fresh', NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'PRODUCE'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruits & Greens') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'pcs', 'pack', 3.0, 0.95,
  45.0, 40.1786, 15.7895, 45.0,
  6.0, 3.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Lemon (fresh)'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-3A219D',
  item_name = 'Lemon',
  description = 'fresh',
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'PRODUCE'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruits & Greens') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'pcs',
  pack_size = 3.0,
  yield_percent = 0.95,
  purchase_price_gross = 45.0,
  purchase_price_net_vat = 40.1786,
  unit_cost = 15.7895,
  last_purchase_cost = 45.0,
  min_alert_level = 3.0,
  current_stock = GREATEST(current_stock, 6.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Lemon (fresh)');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-32184B', 'Orange (fresh)', 'Orange', 'fresh', NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'PRODUCE'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruits & Greens') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Orange (fresh)'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-32184B',
  item_name = 'Orange',
  description = 'fresh',
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'PRODUCE'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruits & Greens') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Orange (fresh)');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-F213F8', 'Pandan (fresh)', 'Pandan', 'fresh', NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'PRODUCE'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruits & Greens') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pandan (fresh)'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-F213F8',
  item_name = 'Pandan',
  description = 'fresh',
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'PRODUCE'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruits & Greens') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Pandan (fresh)');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-36F267', 'Sweet Basil Leaves (fresh)', 'Sweet Basil Leaves', 'fresh', NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'PRODUCE'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruits & Greens') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 1000.0, 1.0,
  699.0, 624.1071, 0.699, 699.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Sweet Basil Leaves (fresh)'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-36F267',
  item_name = 'Sweet Basil Leaves',
  description = 'fresh',
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'PRODUCE'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruits & Greens') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 699.0,
  purchase_price_net_vat = 624.1071,
  unit_cost = 0.699,
  last_purchase_cost = 699.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Sweet Basil Leaves (fresh)');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-04C225', 'Methyl Cellulose', 'Methyl Cellulose', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'COFFEE_TEA'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Special Powders') LIMIT 1),
  'CAFE'::public.inventory_department,
  'g', 'pack', 100.0, 1.0,
  180.0, 160.7143, 1.6071, 180.0,
  200.0, 100.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Methyl Cellulose'));

UPDATE public.inventory_items
SET
  sku = 'BAR-04C225',
  item_name = 'Methyl Cellulose',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'COFFEE_TEA'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Special Powders') LIMIT 1),
  department = 'CAFE'::public.inventory_department,
  unit = 'g',
  pack_size = 100.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 1.6071,
  last_purchase_cost = 180.0,
  min_alert_level = 100.0,
  current_stock = GREATEST(current_stock, 200.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Methyl Cellulose');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-EDEFD9', 'Xantahn Gum', 'Xantahn Gum', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'COFFEE_TEA'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Special Powders') LIMIT 1),
  'CAFE'::public.inventory_department,
  'g', 'pack', 700.0, 1.0,
  180.0, 160.7143, 0.2296, 180.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Xantahn Gum'));

UPDATE public.inventory_items
SET
  sku = 'BAR-EDEFD9',
  item_name = 'Xantahn Gum',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'COFFEE_TEA'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Special Powders') LIMIT 1),
  department = 'CAFE'::public.inventory_department,
  unit = 'g',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.2296,
  last_purchase_cost = 180.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Xantahn Gum');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-B6C465', 'Espresso Beans (Vietman and Brazil) - Pocket Rockets', 'Espresso Beans', 'Vietman and Brazil', 'Pocket Rockets',
  'Roastery Lab',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Roastery Lab') LIMIT 1),
  'COFFEE_TEA'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Coffee Beans') LIMIT 1),
  'CAFE'::public.inventory_department,
  'g', 'pack', 1000.0, 0.98,
  1850.0, 1651.7857, 1.8878, 1850.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Espresso Beans (Vietman and Brazil) - Pocket Rockets'));

UPDATE public.inventory_items
SET
  sku = 'BAR-B6C465',
  item_name = 'Espresso Beans',
  description = 'Vietman and Brazil',
  brand = 'Pocket Rockets',
  supplier_name = 'Roastery Lab',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Roastery Lab') LIMIT 1), supplier_id),
  category = 'COFFEE_TEA'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Coffee Beans') LIMIT 1),
  department = 'CAFE'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 0.98,
  purchase_price_gross = 1850.0,
  purchase_price_net_vat = 1651.7857,
  unit_cost = 1.8878,
  last_purchase_cost = 1850.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Espresso Beans (Vietman and Brazil) - Pocket Rockets');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-55F462', 'Soda Water - Schweppes', 'Soda Water', NULL, 'Schweppes',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Mixers / Sodas') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 320.0, 0.97,
  47.0, 41.9643, 0.1514, 47.0,
  640.0, 320.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Soda Water - Schweppes'));

UPDATE public.inventory_items
SET
  sku = 'BAR-55F462',
  item_name = 'Soda Water',
  description = NULL,
  brand = 'Schweppes',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Mixers / Sodas') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 320.0,
  yield_percent = 0.97,
  purchase_price_gross = 47.0,
  purchase_price_net_vat = 41.9643,
  unit_cost = 0.1514,
  last_purchase_cost = 47.0,
  min_alert_level = 320.0,
  current_stock = GREATEST(current_stock, 640.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Soda Water - Schweppes');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-1900F7', 'Tonic Water - Schweppes', 'Tonic Water', NULL, 'Schweppes',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Mixers / Sodas') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 320.0, 0.97,
  47.0, 41.9643, 0.1514, 47.0,
  640.0, 320.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Tonic Water - Schweppes'));

UPDATE public.inventory_items
SET
  sku = 'BAR-1900F7',
  item_name = 'Tonic Water',
  description = NULL,
  brand = 'Schweppes',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Mixers / Sodas') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 320.0,
  yield_percent = 0.97,
  purchase_price_gross = 47.0,
  purchase_price_net_vat = 41.9643,
  unit_cost = 0.1514,
  last_purchase_cost = 47.0,
  min_alert_level = 320.0,
  current_stock = GREATEST(current_stock, 640.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Tonic Water - Schweppes');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-785A43', 'Tonic Water - Fever Tree', 'Tonic Water', NULL, 'Fever Tree',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Mixers / Sodas') LIMIT 1),
  'BAR'::public.inventory_department,
  'bottle', 'pack', 200.0, 0.98,
  85.0, 75.8929, 0.3872, 85.0,
  400.0, 200.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Tonic Water - Fever Tree'));

UPDATE public.inventory_items
SET
  sku = 'BAR-785A43',
  item_name = 'Tonic Water',
  description = NULL,
  brand = 'Fever Tree',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Mixers / Sodas') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'bottle',
  pack_size = 200.0,
  yield_percent = 0.98,
  purchase_price_gross = 85.0,
  purchase_price_net_vat = 75.8929,
  unit_cost = 0.3872,
  last_purchase_cost = 85.0,
  min_alert_level = 200.0,
  current_stock = GREATEST(current_stock, 400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Tonic Water - Fever Tree');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-437472', '1800 Blanco Teqiula - 1800.0', '1800 Blanco Teqiula', NULL, '1800.0',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 750.0, 0.98,
  1299.0, 1159.8214, 1.7673, 1299.0,
  1500.0, 750.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('1800 Blanco Teqiula - 1800.0'));

UPDATE public.inventory_items
SET
  sku = 'BAR-437472',
  item_name = '1800 Blanco Teqiula',
  description = NULL,
  brand = '1800.0',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 750.0,
  yield_percent = 0.98,
  purchase_price_gross = 1299.0,
  purchase_price_net_vat = 1159.8214,
  unit_cost = 1.7673,
  last_purchase_cost = 1299.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('1800 Blanco Teqiula - 1800.0');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-57691A', 'Amaretto - Monin', 'Amaretto', NULL, 'Monin',
  'Syrup Depot',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Syrup Depot') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 700.0, 1.0,
  1097.0, 979.4643, 1.3992, 1097.0,
  1400.0, 700.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Amaretto - Monin'));

UPDATE public.inventory_items
SET
  sku = 'BAR-57691A',
  item_name = 'Amaretto',
  description = NULL,
  brand = 'Monin',
  supplier_name = 'Syrup Depot',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Syrup Depot') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 1097.0,
  purchase_price_net_vat = 979.4643,
  unit_cost = 1.3992,
  last_purchase_cost = 1097.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Amaretto - Monin');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-B27AEB', 'Amaretto - Orchid', 'Amaretto', NULL, 'Orchid',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 700.0, 1.0,
  329.0, 293.75, 0.4196, 329.0,
  1400.0, 700.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Amaretto - Orchid'));

UPDATE public.inventory_items
SET
  sku = 'BAR-B27AEB',
  item_name = 'Amaretto',
  description = NULL,
  brand = 'Orchid',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 329.0,
  purchase_price_net_vat = 293.75,
  unit_cost = 0.4196,
  last_purchase_cost = 329.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Amaretto - Orchid');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-13BAB8', 'Angostra Bitters', 'Angostra Bitters', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 200.0, 0.97,
  774.0, 691.0714, 3.9897, 774.0,
  400.0, 200.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Angostra Bitters'));

UPDATE public.inventory_items
SET
  sku = 'BAR-13BAB8',
  item_name = 'Angostra Bitters',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 200.0,
  yield_percent = 0.97,
  purchase_price_gross = 774.0,
  purchase_price_net_vat = 691.0714,
  unit_cost = 3.9897,
  last_purchase_cost = 774.0,
  min_alert_level = 200.0,
  current_stock = GREATEST(current_stock, 400.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Angostra Bitters');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-1BC0E4', 'Angostura Bitters', 'Angostura Bitters', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Aromatic Bitters') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 200.0, 0.97,
  774.0, 691.0714, 3.9897, 774.0,
  400.0, 200.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Angostura Bitters'));

UPDATE public.inventory_items
SET
  sku = 'BAR-1BC0E4',
  item_name = 'Angostura Bitters',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Aromatic Bitters') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 200.0,
  yield_percent = 0.97,
  purchase_price_gross = 774.0,
  purchase_price_net_vat = 691.0714,
  unit_cost = 3.9897,
  last_purchase_cost = 774.0,
  min_alert_level = 200.0,
  current_stock = GREATEST(current_stock, 400.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Angostura Bitters');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-A53732', 'Bacardi White Rum', 'Bacardi White Rum', NULL, 'Bacardi',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 750.0, 0.98,
  650.0, 580.3571, 0.8844, 650.0,
  1500.0, 750.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Bacardi White Rum'));

UPDATE public.inventory_items
SET
  sku = 'BAR-A53732',
  item_name = 'Bacardi White Rum',
  description = NULL,
  brand = 'Bacardi',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 750.0,
  yield_percent = 0.98,
  purchase_price_gross = 650.0,
  purchase_price_net_vat = 580.3571,
  unit_cost = 0.8844,
  last_purchase_cost = 650.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Bacardi White Rum');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-1DF1C3', 'Bitter - Campari', 'Bitter', NULL, 'Campari',
  'Alcoline',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 750.0, 0.97,
  1290.0, 1151.7857, 1.7732, 1290.0,
  1500.0, 750.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Bitter - Campari'));

UPDATE public.inventory_items
SET
  sku = 'BAR-1DF1C3',
  item_name = 'Bitter',
  description = NULL,
  brand = 'Campari',
  supplier_name = 'Alcoline',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 750.0,
  yield_percent = 0.97,
  purchase_price_gross = 1290.0,
  purchase_price_net_vat = 1151.7857,
  unit_cost = 1.7732,
  last_purchase_cost = 1290.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Bitter - Campari');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-FE8435', 'Tequila - Cazadores Tequila Reposado', 'Tequila', NULL, 'Cazadores Tequila Reposado',
  'Alcoline',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 750.0, 1.0,
  1850.0, 1651.7857, 2.2024, 1850.0,
  1500.0, 750.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Tequila - Cazadores Tequila Reposado'));

UPDATE public.inventory_items
SET
  sku = 'BAR-FE8435',
  item_name = 'Tequila',
  description = NULL,
  brand = 'Cazadores Tequila Reposado',
  supplier_name = 'Alcoline',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 750.0,
  yield_percent = 1.0,
  purchase_price_gross = 1850.0,
  purchase_price_net_vat = 1651.7857,
  unit_cost = 2.2024,
  last_purchase_cost = 1850.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Tequila - Cazadores Tequila Reposado');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-450196', 'Coconut Rum - Orchid', 'Coconut Rum', NULL, 'Orchid',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 700.0, 0.97,
  362.0, 323.2143, 0.5331, 362.0,
  1400.0, 700.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Coconut Rum - Orchid'));

UPDATE public.inventory_items
SET
  sku = 'BAR-450196',
  item_name = 'Coconut Rum',
  description = NULL,
  brand = 'Orchid',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 0.97,
  purchase_price_gross = 362.0,
  purchase_price_net_vat = 323.2143,
  unit_cost = 0.5331,
  last_purchase_cost = 362.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Coconut Rum - Orchid');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-B75AD5', 'Dark Rum - Very Old Captain', 'Dark Rum', NULL, 'Very Old Captain',
  'SM Kultura',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('SM Kultura') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 750.0, 0.97,
  979.0, 874.1071, 1.3457, 979.0,
  1500.0, 750.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Dark Rum - Very Old Captain'));

UPDATE public.inventory_items
SET
  sku = 'BAR-B75AD5',
  item_name = 'Dark Rum',
  description = NULL,
  brand = 'Very Old Captain',
  supplier_name = 'SM Kultura',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('SM Kultura') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 750.0,
  yield_percent = 0.97,
  purchase_price_gross = 979.0,
  purchase_price_net_vat = 874.1071,
  unit_cost = 1.3457,
  last_purchase_cost = 979.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Dark Rum - Very Old Captain');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-34931C', 'Gin - Zafiro', 'Gin', NULL, 'Zafiro',
  'Alcoline',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.97,
  1750.0, 1562.5, 1.6108, 1750.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Gin - Zafiro'));

UPDATE public.inventory_items
SET
  sku = 'BAR-34931C',
  item_name = 'Gin',
  description = NULL,
  brand = 'Zafiro',
  supplier_name = 'Alcoline',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.97,
  purchase_price_gross = 1750.0,
  purchase_price_net_vat = 1562.5,
  unit_cost = 1.6108,
  last_purchase_cost = 1750.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Gin - Zafiro');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-A14DDF', 'Jim Beam Bourbon', 'Jim Beam Bourbon', NULL, 'Jim Beam',
  'Alcoline',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.98,
  1149.0, 1025.8929, 1.1724, 1149.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Jim Beam Bourbon'));

UPDATE public.inventory_items
SET
  sku = 'BAR-A14DDF',
  item_name = 'Jim Beam Bourbon',
  description = NULL,
  brand = 'Jim Beam',
  supplier_name = 'Alcoline',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.98,
  purchase_price_gross = 1149.0,
  purchase_price_net_vat = 1025.8929,
  unit_cost = 1.1724,
  last_purchase_cost = 1149.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Jim Beam Bourbon');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-886D04', 'Johnnie Walker (Black Label)', 'Johnnie Walker', 'Black Label', 'Johnnie Walker',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.98,
  1249.0, 1115.1786, 1.2745, 1249.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Johnnie Walker (Black Label)'));

UPDATE public.inventory_items
SET
  sku = 'BAR-886D04',
  item_name = 'Johnnie Walker',
  description = 'Black Label',
  brand = 'Johnnie Walker',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.98,
  purchase_price_gross = 1249.0,
  purchase_price_net_vat = 1115.1786,
  unit_cost = 1.2745,
  last_purchase_cost = 1249.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Johnnie Walker (Black Label)');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-98BB47', 'Maker''s Mark Bourbon', 'Maker''s Mark Bourbon', NULL, 'Maker''s Mark',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 700.0, 0.98,
  1599.0, 1427.6786, 2.3309, 1599.0,
  1400.0, 700.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Maker''s Mark Bourbon'));

UPDATE public.inventory_items
SET
  sku = 'BAR-98BB47',
  item_name = 'Maker''s Mark Bourbon',
  description = NULL,
  brand = 'Maker''s Mark',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 0.98,
  purchase_price_gross = 1599.0,
  purchase_price_net_vat = 1427.6786,
  unit_cost = 2.3309,
  last_purchase_cost = 1599.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Maker''s Mark Bourbon');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-784C0C', 'Calamansi Liqueur - Manille', 'Calamansi Liqueur', NULL, 'Manille',
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 750.0, 0.98,
  862.0, 769.6429, 1.1728, 862.0,
  1500.0, 750.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Calamansi Liqueur - Manille'));

UPDATE public.inventory_items
SET
  sku = 'BAR-784C0C',
  item_name = 'Calamansi Liqueur',
  description = NULL,
  brand = 'Manille',
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 750.0,
  yield_percent = 0.98,
  purchase_price_gross = 862.0,
  purchase_price_net_vat = 769.6429,
  unit_cost = 1.1728,
  last_purchase_cost = 862.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Calamansi Liqueur - Manille');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-03C93E', 'Martini Rosso Vermouth', 'Martini Rosso Vermouth', NULL, 'Martini',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.97,
  1090.0, 973.2143, 1.1237, 1090.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Martini Rosso Vermouth'));

UPDATE public.inventory_items
SET
  sku = 'BAR-03C93E',
  item_name = 'Martini Rosso Vermouth',
  description = NULL,
  brand = 'Martini',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.97,
  purchase_price_gross = 1090.0,
  purchase_price_net_vat = 973.2143,
  unit_cost = 1.1237,
  last_purchase_cost = 1090.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Martini Rosso Vermouth');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-83BE46', 'Triple Sec Liquer - Orchid', 'Triple Sec Liquer', NULL, 'Orchid',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 700.0, 0.97,
  392.0, 350.0, 0.5773, 392.0,
  1400.0, 700.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Triple Sec Liquer - Orchid'));

UPDATE public.inventory_items
SET
  sku = 'BAR-83BE46',
  item_name = 'Triple Sec Liquer',
  description = NULL,
  brand = 'Orchid',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 0.97,
  purchase_price_gross = 392.0,
  purchase_price_net_vat = 350.0,
  unit_cost = 0.5773,
  last_purchase_cost = 392.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Triple Sec Liquer - Orchid');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-971EDB', 'Absolut Vodka (stacy''s)', 'Absolut Vodka', 'stacy''s', NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 750.0, 1.0,
  1350.0, 1205.3571, 1.6071, 1350.0,
  1500.0, 750.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Absolut Vodka (stacy''s)'));

UPDATE public.inventory_items
SET
  sku = 'BAR-971EDB',
  item_name = 'Absolut Vodka',
  description = 'stacy''s',
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 750.0,
  yield_percent = 1.0,
  purchase_price_gross = 1350.0,
  purchase_price_net_vat = 1205.3571,
  unit_cost = 1.6071,
  last_purchase_cost = 1350.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Absolut Vodka (stacy''s)');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-2879E0', 'Acid Adjusted Smart C', 'Acid Adjusted Smart C', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Acid Adjusted Smart C'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-2879E0',
  item_name = 'Acid Adjusted Smart C',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Acid Adjusted Smart C');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-DB7F14', 'Aperol', 'Aperol', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'ml', 'pack', 700.0, 1.0,
  1250.0, 1116.0714, 1.5944, 1250.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Aperol'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-DB7F14',
  item_name = 'Aperol',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 1250.0,
  purchase_price_net_vat = 1116.0714,
  unit_cost = 1.5944,
  last_purchase_cost = 1250.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Aperol');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-6FD168', 'Ginger Ale - Canada Dry', 'Ginger Ale', NULL, 'Canada Dry',
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Non alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 700.0, 1.0,
  1750.0, 1562.5, 2.2321, 1750.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Ginger Ale - Canada Dry'));

UPDATE public.inventory_items
SET
  sku = 'BAR-6FD168',
  item_name = 'Ginger Ale',
  description = NULL,
  brand = 'Canada Dry',
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Non alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 1750.0,
  purchase_price_net_vat = 1562.5,
  unit_cost = 2.2321,
  last_purchase_cost = 1750.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Ginger Ale - Canada Dry');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-7D1D9B', 'Lemon Lime (Sparkling) - Bundaberg', 'Lemon Lime', 'Sparkling', 'Bundaberg',
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Non alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Lemon Lime (Sparkling) - Bundaberg'));

UPDATE public.inventory_items
SET
  sku = 'BAR-7D1D9B',
  item_name = 'Lemon Lime',
  description = 'Sparkling',
  brand = 'Bundaberg',
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Non alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Lemon Lime (Sparkling) - Bundaberg');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-864766', 'Coke Regular (Regular size) - Coca-cola', 'Coke Regular', 'Regular size', 'Coca-cola',
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Non alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Coke Regular (Regular size) - Coca-cola'));

UPDATE public.inventory_items
SET
  sku = 'BAR-864766',
  item_name = 'Coke Regular',
  description = 'Regular size',
  brand = 'Coca-cola',
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Non alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Coke Regular (Regular size) - Coca-cola');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-733EEB', 'Coke Regular (mini size) - Coca-cola', 'Coke Regular', 'mini size', 'Coca-cola',
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Non alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Coke Regular (mini size) - Coca-cola'));

UPDATE public.inventory_items
SET
  sku = 'BAR-733EEB',
  item_name = 'Coke Regular',
  description = 'mini size',
  brand = 'Coca-cola',
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Non alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Coke Regular (mini size) - Coca-cola');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-F2174F', 'Coke Zero (Regular size)', 'Coke Zero', 'Regular size', NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Coke Zero (Regular size)'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-F2174F',
  item_name = 'Coke Zero',
  description = 'Regular size',
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Coke Zero (Regular size)');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-2207CB', 'Coke Regular (mini size)', 'Coke Regular', 'mini size', NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Coke Regular (mini size)'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-2207CB',
  item_name = 'Coke Regular',
  description = 'mini size',
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Coke Regular (mini size)');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-F52F86', 'Del Monte Pineapple Juice', 'Del Monte Pineapple Juice', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'ml', 'pack', 330.0, 1.0,
  85.0, 75.8929, 0.23, 85.0,
  660.0, 330.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Del Monte Pineapple Juice'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-F52F86',
  item_name = 'Del Monte Pineapple Juice',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'ml',
  pack_size = 330.0,
  yield_percent = 1.0,
  purchase_price_gross = 85.0,
  purchase_price_net_vat = 75.8929,
  unit_cost = 0.23,
  last_purchase_cost = 85.0,
  min_alert_level = 330.0,
  current_stock = GREATEST(current_stock, 660.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Del Monte Pineapple Juice');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-8D5E01', 'Farm Fresh Milk', 'Farm Fresh Milk', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'ml', 'pack', 1000.0, 1.0,
  165.0, 147.3214, 0.1473, 165.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Farm Fresh Milk'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-8D5E01',
  item_name = 'Farm Fresh Milk',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 165.0,
  purchase_price_net_vat = 147.3214,
  unit_cost = 0.1473,
  last_purchase_cost = 165.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Farm Fresh Milk');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-95B21B', 'Hibiscus-Infused Tequila', 'Hibiscus-Infused Tequila', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'ml', 'pack', 750.0, 1.0,
  1850.0, 1651.7857, 2.2024, 1850.0,
  1500.0, 750.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Hibiscus-Infused Tequila'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-95B21B',
  item_name = 'Hibiscus-Infused Tequila',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'ml',
  pack_size = 750.0,
  yield_percent = 1.0,
  purchase_price_gross = 1850.0,
  purchase_price_net_vat = 1651.7857,
  unit_cost = 2.2024,
  last_purchase_cost = 1850.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Hibiscus-Infused Tequila');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-CD6CD3', 'Johnny Walker Black Label', 'Johnny Walker Black Label', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Johnny Walker Black Label'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-CD6CD3',
  item_name = 'Johnny Walker Black Label',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Johnny Walker Black Label');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-B14B18', 'Le Minerale', 'Le Minerale', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Le Minerale'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-B14B18',
  item_name = 'Le Minerale',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Le Minerale');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-B4DBE0', 'Martini Rossi Vermouth', 'Martini Rossi Vermouth', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Martini Rossi Vermouth'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-B4DBE0',
  item_name = 'Martini Rossi Vermouth',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Martini Rossi Vermouth');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-93935F', 'Moët & Chandon', 'Moët & Chandon', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Moët & Chandon'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-93935F',
  item_name = 'Moët & Chandon',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Moët & Chandon');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-6979C7', 'Orchid Coconut Rum', 'Orchid Coconut Rum', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'ml', 'pack', 750.0, 1.0,
  980.0, 875.0, 1.1667, 980.0,
  1500.0, 750.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Orchid Coconut Rum'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-6979C7',
  item_name = 'Orchid Coconut Rum',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'ml',
  pack_size = 750.0,
  yield_percent = 1.0,
  purchase_price_gross = 980.0,
  purchase_price_net_vat = 875.0,
  unit_cost = 1.1667,
  last_purchase_cost = 980.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Orchid Coconut Rum');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-B7B6D4', 'Orchid Triple Sec', 'Orchid Triple Sec', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Orchid Triple Sec'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-B7B6D4',
  item_name = 'Orchid Triple Sec',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Orchid Triple Sec');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-10CD2B', 'Beer (Pale Pilsen) - San Miguel', 'Beer', 'Pale Pilsen', 'San Miguel',
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 330.0, 1.0,
  95.0, 84.8214, 0.257, 95.0,
  660.0, 330.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Beer (Pale Pilsen) - San Miguel'));

UPDATE public.inventory_items
SET
  sku = 'BAR-10CD2B',
  item_name = 'Beer',
  description = 'Pale Pilsen',
  brand = 'San Miguel',
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 330.0,
  yield_percent = 1.0,
  purchase_price_gross = 95.0,
  purchase_price_net_vat = 84.8214,
  unit_cost = 0.257,
  last_purchase_cost = 95.0,
  min_alert_level = 330.0,
  current_stock = GREATEST(current_stock, 660.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Beer (Pale Pilsen) - San Miguel');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-0F4FAE', 'Beer (San Mig Light) - San Miguel', 'Beer', 'San Mig Light', 'San Miguel',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 330.0, 1.0,
  95.0, 84.8214, 0.257, 95.0,
  660.0, 330.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Beer (San Mig Light) - San Miguel'));

UPDATE public.inventory_items
SET
  sku = 'BAR-0F4FAE',
  item_name = 'Beer',
  description = 'San Mig Light',
  brand = 'San Miguel',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 330.0,
  yield_percent = 1.0,
  purchase_price_gross = 95.0,
  purchase_price_net_vat = 84.8214,
  unit_cost = 0.257,
  last_purchase_cost = 95.0,
  min_alert_level = 330.0,
  current_stock = GREATEST(current_stock, 660.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Beer (San Mig Light) - San Miguel');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-D41A6C', 'Schweppes Soda Water', 'Schweppes Soda Water', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'ml', 'pack', 330.0, 1.0,
  85.0, 75.8929, 0.23, 85.0,
  660.0, 330.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Schweppes Soda Water'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-D41A6C',
  item_name = 'Schweppes Soda Water',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'ml',
  pack_size = 330.0,
  yield_percent = 1.0,
  purchase_price_gross = 85.0,
  purchase_price_net_vat = 75.8929,
  unit_cost = 0.23,
  last_purchase_cost = 85.0,
  min_alert_level = 330.0,
  current_stock = GREATEST(current_stock, 660.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Schweppes Soda Water');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-D29BBA', 'Sprite - Coca-Cola', 'Sprite', NULL, 'Coca-Cola',
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Non alcoholic Beverages') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Sprite - Coca-Cola'));

UPDATE public.inventory_items
SET
  sku = 'BAR-D29BBA',
  item_name = 'Sprite',
  description = NULL,
  brand = 'Coca-Cola',
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Non alcoholic Beverages') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Sprite - Coca-Cola');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'KITCHEN-936BC8', 'Wilkins Pure', 'Wilkins Pure', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'DRY_GOODS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  'KITCHEN'::public.inventory_department,
  'g', 'pack', 500.0, 1.0,
  180.0, 160.7143, 0.3214, 180.0,
  1000.0, 500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Wilkins Pure'));

UPDATE public.inventory_items
SET
  sku = 'KITCHEN-936BC8',
  item_name = 'Wilkins Pure',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'DRY_GOODS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Kitchen & Pantry') LIMIT 1),
  department = 'KITCHEN'::public.inventory_department,
  unit = 'g',
  pack_size = 500.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.3214,
  last_purchase_cost = 180.0,
  min_alert_level = 500.0,
  current_stock = GREATEST(current_stock, 1000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Wilkins Pure');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-E215FF', 'Tequila (1800 Blanco) - 1800.0', 'Tequila', '1800 Blanco', '1800.0',
  'Alcoline',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 750.0, 0.98,
  1299.0, 1159.8214, 1.7673, 1299.0,
  1500.0, 750.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Tequila (1800 Blanco) - 1800.0'));

UPDATE public.inventory_items
SET
  sku = 'BAR-E215FF',
  item_name = 'Tequila',
  description = '1800 Blanco',
  brand = '1800.0',
  supplier_name = 'Alcoline',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 750.0,
  yield_percent = 0.98,
  purchase_price_gross = 1299.0,
  purchase_price_net_vat = 1159.8214,
  unit_cost = 1.7673,
  last_purchase_cost = 1299.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Tequila (1800 Blanco) - 1800.0');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-C01F29', 'Tequila (Reposado) - Cazadores', 'Tequila', 'Reposado', 'Cazadores',
  'Alcoline',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 750.0, 1.0,
  1850.0, 1651.7857, 2.2024, 1850.0,
  1500.0, 750.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Tequila (Reposado) - Cazadores'));

UPDATE public.inventory_items
SET
  sku = 'BAR-C01F29',
  item_name = 'Tequila',
  description = 'Reposado',
  brand = 'Cazadores',
  supplier_name = 'Alcoline',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 750.0,
  yield_percent = 1.0,
  purchase_price_gross = 1850.0,
  purchase_price_net_vat = 1651.7857,
  unit_cost = 2.2024,
  last_purchase_cost = 1850.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Tequila (Reposado) - Cazadores');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-4169AA', 'Amaretto - Lazzaroni', 'Amaretto', NULL, 'Lazzaroni',
  'Bacchus',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Bacchus') LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 700.0, 1.0,
  1250.0, 1116.0714, 1.5944, 1250.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Amaretto - Lazzaroni'));

UPDATE public.inventory_items
SET
  sku = 'BAR-4169AA',
  item_name = 'Amaretto',
  description = NULL,
  brand = 'Lazzaroni',
  supplier_name = 'Bacchus',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Bacchus') LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 1250.0,
  purchase_price_net_vat = 1116.0714,
  unit_cost = 1.5944,
  last_purchase_cost = 1250.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Amaretto - Lazzaroni');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-DC243A', 'Rum (White) - Bacardi', 'Rum', 'White', 'Bacardi',
  'Alcoline',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 750.0, 0.98,
  650.0, 580.3571, 0.8844, 650.0,
  1500.0, 750.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Rum (White) - Bacardi'));

UPDATE public.inventory_items
SET
  sku = 'BAR-DC243A',
  item_name = 'Rum',
  description = 'White',
  brand = 'Bacardi',
  supplier_name = 'Alcoline',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 750.0,
  yield_percent = 0.98,
  purchase_price_gross = 650.0,
  purchase_price_net_vat = 580.3571,
  unit_cost = 0.8844,
  last_purchase_cost = 650.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Rum (White) - Bacardi');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-C6053B', 'Rum (Dark) - Very Old Captain', 'Rum', 'Dark', 'Very Old Captain',
  'SM Kultura',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('SM Kultura') LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 750.0, 0.97,
  979.0, 874.1071, 1.3457, 979.0,
  1500.0, 750.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Rum (Dark) - Very Old Captain'));

UPDATE public.inventory_items
SET
  sku = 'BAR-C6053B',
  item_name = 'Rum',
  description = 'Dark',
  brand = 'Very Old Captain',
  supplier_name = 'SM Kultura',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('SM Kultura') LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 750.0,
  yield_percent = 0.97,
  purchase_price_gross = 979.0,
  purchase_price_net_vat = 874.1071,
  unit_cost = 1.3457,
  last_purchase_cost = 979.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Rum (Dark) - Very Old Captain');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-CE004A', 'Rum (Spiced) - Sailor Jerry', 'Rum', 'Spiced', 'Sailor Jerry',
  'Alcoline',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 700.0, 1.0,
  980.0, 875.0, 1.25, 980.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Rum (Spiced) - Sailor Jerry'));

UPDATE public.inventory_items
SET
  sku = 'BAR-CE004A',
  item_name = 'Rum',
  description = 'Spiced',
  brand = 'Sailor Jerry',
  supplier_name = 'Alcoline',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 980.0,
  purchase_price_net_vat = 875.0,
  unit_cost = 1.25,
  last_purchase_cost = 980.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Rum (Spiced) - Sailor Jerry');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-030B1B', 'Bourbon - Jim Beam', 'Bourbon', NULL, 'Jim Beam',
  'Alcoline',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.98,
  1149.0, 1025.8929, 1.1724, 1149.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Bourbon - Jim Beam'));

UPDATE public.inventory_items
SET
  sku = 'BAR-030B1B',
  item_name = 'Bourbon',
  description = NULL,
  brand = 'Jim Beam',
  supplier_name = 'Alcoline',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.98,
  purchase_price_gross = 1149.0,
  purchase_price_net_vat = 1025.8929,
  unit_cost = 1.1724,
  last_purchase_cost = 1149.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Bourbon - Jim Beam');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-8E396B', 'Whiskey - Maker''s Mark', 'Whiskey', NULL, 'Maker''s Mark',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 750.0, 0.98,
  1599.0, 1427.6786, 2.1755, 1599.0,
  1500.0, 750.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Whiskey - Maker''s Mark'));

UPDATE public.inventory_items
SET
  sku = 'BAR-8E396B',
  item_name = 'Whiskey',
  description = NULL,
  brand = 'Maker''s Mark',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 750.0,
  yield_percent = 0.98,
  purchase_price_gross = 1599.0,
  purchase_price_net_vat = 1427.6786,
  unit_cost = 2.1755,
  last_purchase_cost = 1599.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Whiskey - Maker''s Mark');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-97A6F3', 'Whiskey - Jameson', 'Whiskey', NULL, 'Jameson',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 700.0, 1.0,
  1450.0, 1294.6429, 1.8495, 1450.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Whiskey - Jameson'));

UPDATE public.inventory_items
SET
  sku = 'BAR-97A6F3',
  item_name = 'Whiskey',
  description = NULL,
  brand = 'Jameson',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 1450.0,
  purchase_price_net_vat = 1294.6429,
  unit_cost = 1.8495,
  last_purchase_cost = 1450.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Whiskey - Jameson');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-28B17F', 'Whiskey (Black Label) - Johnnie Walker', 'Whiskey', 'Black Label', 'Johnnie Walker',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.98,
  1249.0, 1115.1786, 1.2745, 1249.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Whiskey (Black Label) - Johnnie Walker'));

UPDATE public.inventory_items
SET
  sku = 'BAR-28B17F',
  item_name = 'Whiskey',
  description = 'Black Label',
  brand = 'Johnnie Walker',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.98,
  purchase_price_gross = 1249.0,
  purchase_price_net_vat = 1115.1786,
  unit_cost = 1.2745,
  last_purchase_cost = 1249.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Whiskey (Black Label) - Johnnie Walker');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-C55B28', 'Whiskey (12 Years) - Glenfidich', 'Whiskey', '12 Years', 'Glenfidich',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 700.0, 1.0,
  4200.0, 3750.0, 5.3571, 4200.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Whiskey (12 Years) - Glenfidich'));

UPDATE public.inventory_items
SET
  sku = 'BAR-C55B28',
  item_name = 'Whiskey',
  description = '12 Years',
  brand = 'Glenfidich',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 4200.0,
  purchase_price_net_vat = 3750.0,
  unit_cost = 5.3571,
  last_purchase_cost = 4200.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Whiskey (12 Years) - Glenfidich');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-9168A0', 'Whiskey (12 Years) - Maccalan', 'Whiskey', '12 Years', 'Maccalan',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 700.0, 1.0,
  4200.0, 3750.0, 5.3571, 4200.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Whiskey (12 Years) - Maccalan'));

UPDATE public.inventory_items
SET
  sku = 'BAR-9168A0',
  item_name = 'Whiskey',
  description = '12 Years',
  brand = 'Maccalan',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 4200.0,
  purchase_price_net_vat = 3750.0,
  unit_cost = 5.3571,
  last_purchase_cost = 4200.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Whiskey (12 Years) - Maccalan');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-BAA800', 'Gin - Sip Smith', 'Gin', NULL, 'Sip Smith',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 700.0, 1.0,
  1750.0, 1562.5, 2.2321, 1750.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Gin - Sip Smith'));

UPDATE public.inventory_items
SET
  sku = 'BAR-BAA800',
  item_name = 'Gin',
  description = NULL,
  brand = 'Sip Smith',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 1750.0,
  purchase_price_net_vat = 1562.5,
  unit_cost = 2.2321,
  last_purchase_cost = 1750.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Gin - Sip Smith');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-E14836', 'Gin - Nordes', 'Gin', NULL, 'Nordes',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 700.0, 1.0,
  1750.0, 1562.5, 2.2321, 1750.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Gin - Nordes'));

UPDATE public.inventory_items
SET
  sku = 'BAR-E14836',
  item_name = 'Gin',
  description = NULL,
  brand = 'Nordes',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 1750.0,
  purchase_price_net_vat = 1562.5,
  unit_cost = 2.2321,
  last_purchase_cost = 1750.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Gin - Nordes');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-A965D0', 'Gin (Con Limone) - Malfy', 'Gin', 'Con Limone', 'Malfy',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 700.0, 1.0,
  1750.0, 1562.5, 2.2321, 1750.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Gin (Con Limone) - Malfy'));

UPDATE public.inventory_items
SET
  sku = 'BAR-A965D0',
  item_name = 'Gin',
  description = 'Con Limone',
  brand = 'Malfy',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 1750.0,
  purchase_price_net_vat = 1562.5,
  unit_cost = 2.2321,
  last_purchase_cost = 1750.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Gin (Con Limone) - Malfy');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-8B6243', 'Gin (Gin Rosa) - Malfy', 'Gin', 'Gin Rosa', 'Malfy',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 700.0, 1.0,
  1750.0, 1562.5, 2.2321, 1750.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Gin (Gin Rosa) - Malfy'));

UPDATE public.inventory_items
SET
  sku = 'BAR-8B6243',
  item_name = 'Gin',
  description = 'Gin Rosa',
  brand = 'Malfy',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 1750.0,
  purchase_price_net_vat = 1562.5,
  unit_cost = 2.2321,
  last_purchase_cost = 1750.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Gin (Gin Rosa) - Malfy');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-580897', 'Gin (Classic) - Zafiro', 'Gin', 'Classic', 'Zafiro',
  'Alcoline',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.97,
  1750.0, 1562.5, 1.6108, 1750.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Gin (Classic) - Zafiro'));

UPDATE public.inventory_items
SET
  sku = 'BAR-580897',
  item_name = 'Gin',
  description = 'Classic',
  brand = 'Zafiro',
  supplier_name = 'Alcoline',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.97,
  purchase_price_gross = 1750.0,
  purchase_price_net_vat = 1562.5,
  unit_cost = 1.6108,
  last_purchase_cost = 1750.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Gin (Classic) - Zafiro');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-6E42C2', 'Absolut Vodka', 'Absolut Vodka', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 1000.0, 1.0,
  1350.0, 1205.3571, 1.2054, 1350.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Absolut Vodka'));

UPDATE public.inventory_items
SET
  sku = 'BAR-6E42C2',
  item_name = 'Absolut Vodka',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Spirits & Liquor') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 1350.0,
  purchase_price_net_vat = 1205.3571,
  unit_cost = 1.2054,
  last_purchase_cost = 1350.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Absolut Vodka');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-0497B6', 'Italian Aperitif - Aperol', 'Italian Aperitif', NULL, 'Aperol',
  'Alcoline',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Wines And Aperitifs') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 700.0, 1.0,
  1250.0, 1116.0714, 1.5944, 1250.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Italian Aperitif - Aperol'));

UPDATE public.inventory_items
SET
  sku = 'BAR-0497B6',
  item_name = 'Italian Aperitif',
  description = NULL,
  brand = 'Aperol',
  supplier_name = 'Alcoline',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Wines And Aperitifs') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 1250.0,
  purchase_price_net_vat = 1116.0714,
  unit_cost = 1.5944,
  last_purchase_cost = 1250.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Italian Aperitif - Aperol');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-B915A3', 'Vermouth (Rosso; Sweet Red) - Martini', 'Vermouth', 'Rosso; Sweet Red', 'Martini',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Rose Aperitif') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.97,
  1090.0, 973.2143, 1.1237, 1090.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Vermouth (Rosso; Sweet Red) - Martini'));

UPDATE public.inventory_items
SET
  sku = 'BAR-B915A3',
  item_name = 'Vermouth',
  description = 'Rosso; Sweet Red',
  brand = 'Martini',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Rose Aperitif') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.97,
  purchase_price_gross = 1090.0,
  purchase_price_net_vat = 973.2143,
  unit_cost = 1.1237,
  last_purchase_cost = 1090.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Vermouth (Rosso; Sweet Red) - Martini');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-D68E9A', 'Vermouth (Rosso; Sweet Red) - Gancia', 'Vermouth', 'Rosso; Sweet Red', 'Gancia',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Rose Aperitif') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 1000.0, 1.0,
  180.0, 160.7143, 0.1607, 180.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Vermouth (Rosso; Sweet Red) - Gancia'));

UPDATE public.inventory_items
SET
  sku = 'BAR-D68E9A',
  item_name = 'Vermouth',
  description = 'Rosso; Sweet Red',
  brand = 'Gancia',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Rose Aperitif') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.1607,
  last_purchase_cost = 180.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Vermouth (Rosso; Sweet Red) - Gancia');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-02AF71', 'Vermouth (Blanco) - Gancia', 'Vermouth', 'Blanco', 'Gancia',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Rose Aperitif') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 1000.0, 1.0,
  180.0, 160.7143, 0.1607, 180.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Vermouth (Blanco) - Gancia'));

UPDATE public.inventory_items
SET
  sku = 'BAR-02AF71',
  item_name = 'Vermouth',
  description = 'Blanco',
  brand = 'Gancia',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Rose Aperitif') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 180.0,
  purchase_price_net_vat = 160.7143,
  unit_cost = 0.1607,
  last_purchase_cost = 180.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Vermouth (Blanco) - Gancia');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-FBBACE', 'White Wine (Bordeaux; France; Old World) - Chateau Haut Pasquet', 'White Wine', 'Bordeaux; France; Old World', 'Chateau Haut Pasquet',
  'Santis',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Santis') LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Rose Aperitif') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 750.0, 1.0,
  950.0, 848.2143, 1.131, 950.0,
  1500.0, 750.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('White Wine (Bordeaux; France; Old World) - Chateau Haut Pasquet'));

UPDATE public.inventory_items
SET
  sku = 'BAR-FBBACE',
  item_name = 'White Wine',
  description = 'Bordeaux; France; Old World',
  brand = 'Chateau Haut Pasquet',
  supplier_name = 'Santis',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Santis') LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Rose Aperitif') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 750.0,
  yield_percent = 1.0,
  purchase_price_gross = 950.0,
  purchase_price_net_vat = 848.2143,
  unit_cost = 1.131,
  last_purchase_cost = 950.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('White Wine (Bordeaux; France; Old World) - Chateau Haut Pasquet');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-4E2DCF', 'White Wine - Sauvignon Blanc (South Africa; New World) - Craggy Range', 'White Wine - Sauvignon Blanc', 'South Africa; New World', 'Craggy Range',
  'Santis',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Santis') LIMIT 1),
  'WINE_BEER'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('White Wine - Chardonnay') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 750.0, 1.0,
  950.0, 848.2143, 1.131, 950.0,
  1500.0, 750.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('White Wine - Sauvignon Blanc (South Africa; New World) - Craggy Range'));

UPDATE public.inventory_items
SET
  sku = 'BAR-4E2DCF',
  item_name = 'White Wine - Sauvignon Blanc',
  description = 'South Africa; New World',
  brand = 'Craggy Range',
  supplier_name = 'Santis',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Santis') LIMIT 1), supplier_id),
  category = 'WINE_BEER'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('White Wine - Chardonnay') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 750.0,
  yield_percent = 1.0,
  purchase_price_gross = 950.0,
  purchase_price_net_vat = 848.2143,
  unit_cost = 1.131,
  last_purchase_cost = 950.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('White Wine - Sauvignon Blanc (South Africa; New World) - Craggy Range');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-6A1CC2', 'Red Wine (South Africa; New World) - Craggy Range', 'Red Wine', 'South Africa; New World', 'Craggy Range',
  'Santis',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Santis') LIMIT 1),
  'WINE_BEER'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('White Wine - Chardonnay') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 750.0, 1.0,
  950.0, 848.2143, 1.131, 950.0,
  1500.0, 750.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Red Wine (South Africa; New World) - Craggy Range'));

UPDATE public.inventory_items
SET
  sku = 'BAR-6A1CC2',
  item_name = 'Red Wine',
  description = 'South Africa; New World',
  brand = 'Craggy Range',
  supplier_name = 'Santis',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Santis') LIMIT 1), supplier_id),
  category = 'WINE_BEER'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('White Wine - Chardonnay') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 750.0,
  yield_percent = 1.0,
  purchase_price_gross = 950.0,
  purchase_price_net_vat = 848.2143,
  unit_cost = 1.131,
  last_purchase_cost = 950.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Red Wine (South Africa; New World) - Craggy Range');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-F054E3', 'Red Wine - Sangiovese (Old World) - Fantini', 'Red Wine - Sangiovese', 'Old World', 'Fantini',
  'Santis',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Santis') LIMIT 1),
  'WINE_BEER'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('White Wine - Chardonnay') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 1500.0, 1.0,
  950.0, 848.2143, 0.5655, 950.0,
  3000.0, 1500.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Red Wine - Sangiovese (Old World) - Fantini'));

UPDATE public.inventory_items
SET
  sku = 'BAR-F054E3',
  item_name = 'Red Wine - Sangiovese',
  description = 'Old World',
  brand = 'Fantini',
  supplier_name = 'Santis',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Santis') LIMIT 1), supplier_id),
  category = 'WINE_BEER'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('White Wine - Chardonnay') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 1500.0,
  yield_percent = 1.0,
  purchase_price_gross = 950.0,
  purchase_price_net_vat = 848.2143,
  unit_cost = 0.5655,
  last_purchase_cost = 950.0,
  min_alert_level = 1500.0,
  current_stock = GREATEST(current_stock, 3000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Red Wine - Sangiovese (Old World) - Fantini');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-21EF16', 'Sparkling Wine (Bellini; Ready to drink cocktail) - Cipriani', 'Sparkling Wine', 'Bellini; Ready to drink cocktail', 'Cipriani',
  'Bacchus',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Bacchus') LIMIT 1),
  'WINE_BEER'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Red Wine - Merlot') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 700.0, 1.0,
  950.0, 848.2143, 1.2117, 950.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Sparkling Wine (Bellini; Ready to drink cocktail) - Cipriani'));

UPDATE public.inventory_items
SET
  sku = 'BAR-21EF16',
  item_name = 'Sparkling Wine',
  description = 'Bellini; Ready to drink cocktail',
  brand = 'Cipriani',
  supplier_name = 'Bacchus',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Bacchus') LIMIT 1), supplier_id),
  category = 'WINE_BEER'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Red Wine - Merlot') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 950.0,
  purchase_price_net_vat = 848.2143,
  unit_cost = 1.2117,
  last_purchase_cost = 950.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Sparkling Wine (Bellini; Ready to drink cocktail) - Cipriani');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-A2AA3A', 'Italian Liqueur (Red Bitter) - Campari', 'Italian Liqueur', 'Red Bitter', 'Campari',
  'Alcoline',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Italian Liqueur') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 750.0, 0.97,
  1290.0, 1151.7857, 1.7732, 1290.0,
  1500.0, 750.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Italian Liqueur (Red Bitter) - Campari'));

UPDATE public.inventory_items
SET
  sku = 'BAR-A2AA3A',
  item_name = 'Italian Liqueur',
  description = 'Red Bitter',
  brand = 'Campari',
  supplier_name = 'Alcoline',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Alcoline') LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Italian Liqueur') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 750.0,
  yield_percent = 0.97,
  purchase_price_gross = 1290.0,
  purchase_price_net_vat = 1151.7857,
  unit_cost = 1.7732,
  last_purchase_cost = 1290.0,
  min_alert_level = 750.0,
  current_stock = GREATEST(current_stock, 1500.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Italian Liqueur (Red Bitter) - Campari');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-7BAFB7', 'Bottled Water - Le Minerale', 'Bottled Water', NULL, 'Le Minerale',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Soda Water') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 330.0, 1.0,
  85.0, 75.8929, 0.23, 85.0,
  660.0, 330.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Bottled Water - Le Minerale'));

UPDATE public.inventory_items
SET
  sku = 'BAR-7BAFB7',
  item_name = 'Bottled Water',
  description = NULL,
  brand = 'Le Minerale',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Soda Water') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 330.0,
  yield_percent = 1.0,
  purchase_price_gross = 85.0,
  purchase_price_net_vat = 75.8929,
  unit_cost = 0.23,
  last_purchase_cost = 85.0,
  min_alert_level = 330.0,
  current_stock = GREATEST(current_stock, 660.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Bottled Water - Le Minerale');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-AF7E16', 'Bottled Water - Wilkins Pure', 'Bottled Water', NULL, 'Wilkins Pure',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Soda Water') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 330.0, 1.0,
  85.0, 75.8929, 0.23, 85.0,
  660.0, 330.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Bottled Water - Wilkins Pure'));

UPDATE public.inventory_items
SET
  sku = 'BAR-AF7E16',
  item_name = 'Bottled Water',
  description = NULL,
  brand = 'Wilkins Pure',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Soda Water') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 330.0,
  yield_percent = 1.0,
  purchase_price_gross = 85.0,
  purchase_price_net_vat = 75.8929,
  unit_cost = 0.23,
  last_purchase_cost = 85.0,
  min_alert_level = 330.0,
  current_stock = GREATEST(current_stock, 660.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Bottled Water - Wilkins Pure');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-17B40B', 'Lemon Lime & Bitters (Sparkling) - Bundaberg', 'Lemon Lime & Bitters', 'Sparkling', 'Bundaberg',
  'Marketplace',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Soda Water') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 200.0, 1.0,
  1150.0, 1026.7857, 5.1339, 1150.0,
  400.0, 200.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Lemon Lime & Bitters (Sparkling) - Bundaberg'));

UPDATE public.inventory_items
SET
  sku = 'BAR-17B40B',
  item_name = 'Lemon Lime & Bitters',
  description = 'Sparkling',
  brand = 'Bundaberg',
  supplier_name = 'Marketplace',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Marketplace') LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Soda Water') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 200.0,
  yield_percent = 1.0,
  purchase_price_gross = 1150.0,
  purchase_price_net_vat = 1026.7857,
  unit_cost = 5.1339,
  last_purchase_cost = 1150.0,
  min_alert_level = 200.0,
  current_stock = GREATEST(current_stock, 400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Lemon Lime & Bitters (Sparkling) - Bundaberg');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-0D4F92', 'Coke Zero (Regular size) - Coca-cola', 'Coke Zero', 'Regular size', 'Coca-cola',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Soda') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 330.0, 1.0,
  85.0, 75.8929, 0.23, 85.0,
  660.0, 330.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Coke Zero (Regular size) - Coca-cola'));

UPDATE public.inventory_items
SET
  sku = 'BAR-0D4F92',
  item_name = 'Coke Zero',
  description = 'Regular size',
  brand = 'Coca-cola',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Soda') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 330.0,
  yield_percent = 1.0,
  purchase_price_gross = 85.0,
  purchase_price_net_vat = 75.8929,
  unit_cost = 0.23,
  last_purchase_cost = 85.0,
  min_alert_level = 330.0,
  current_stock = GREATEST(current_stock, 660.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Coke Zero (Regular size) - Coca-cola');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-5546A5', 'Salted Caramel', 'Salted Caramel', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Syrup') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 700.0, 1.0,
  650.0, 580.3571, 0.8291, 650.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Salted Caramel'));

UPDATE public.inventory_items
SET
  sku = 'BAR-5546A5',
  item_name = 'Salted Caramel',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Syrup') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 650.0,
  purchase_price_net_vat = 580.3571,
  unit_cost = 0.8291,
  last_purchase_cost = 650.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Salted Caramel');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-D66181', 'White Chocolate', 'White Chocolate', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Syrup') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 700.0, 1.0,
  650.0, 580.3571, 0.8291, 650.0,
  1400.0, 700.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('White Chocolate'));

UPDATE public.inventory_items
SET
  sku = 'BAR-D66181',
  item_name = 'White Chocolate',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Syrup') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 700.0,
  yield_percent = 1.0,
  purchase_price_gross = 650.0,
  purchase_price_net_vat = 580.3571,
  unit_cost = 0.8291,
  last_purchase_cost = 650.0,
  min_alert_level = 700.0,
  current_stock = GREATEST(current_stock, 1400.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('White Chocolate');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-60D7A8', 'Pure Cane Sugar', 'Pure Cane Sugar', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Syrup') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 1000.0, 1.0,
  650.0, 580.3571, 0.5804, 650.0,
  2000.0, 1000.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pure Cane Sugar'));

UPDATE public.inventory_items
SET
  sku = 'BAR-60D7A8',
  item_name = 'Pure Cane Sugar',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Syrup') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 1.0,
  purchase_price_gross = 650.0,
  purchase_price_net_vat = 580.3571,
  unit_cost = 0.5804,
  last_purchase_cost = 650.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Pure Cane Sugar');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-D65EB4', 'Vanilla - Monin', 'Vanilla', NULL, 'Monin',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SYRUPS_MIXERS'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Syrup') LIMIT 1),
  'BAR'::public.inventory_department,
  'ml', 'pack', 1000.0, 0.95,
  854.0, 762.5, 0.8989, 854.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Vanilla - Monin'));

UPDATE public.inventory_items
SET
  sku = 'BAR-D65EB4',
  item_name = 'Vanilla',
  description = NULL,
  brand = 'Monin',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SYRUPS_MIXERS'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Syrup') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'ml',
  pack_size = 1000.0,
  yield_percent = 0.95,
  purchase_price_gross = 854.0,
  purchase_price_net_vat = 762.5,
  unit_cost = 0.8989,
  last_purchase_cost = 854.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Vanilla - Monin');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-95E28D', 'Lychee - Monin', 'Lychee', NULL, 'Monin',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'PRODUCE'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruit Mix') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 1000.0, 0.95,
  1151.0, 1027.6786, 1.2116, 1151.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Lychee - Monin'));

UPDATE public.inventory_items
SET
  sku = 'BAR-95E28D',
  item_name = 'Lychee',
  description = NULL,
  brand = 'Monin',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'PRODUCE'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruit Mix') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 0.95,
  purchase_price_gross = 1151.0,
  purchase_price_net_vat = 1027.6786,
  unit_cost = 1.2116,
  last_purchase_cost = 1151.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Lychee - Monin');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-AC30FE', 'Strawberry - Monin', 'Strawberry', NULL, 'Monin',
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'PRODUCE'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruit Mix') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 1000.0, 0.95,
  1151.0, 1027.6786, 1.2116, 1151.0,
  2000.0, 1000.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Strawberry - Monin'));

UPDATE public.inventory_items
SET
  sku = 'BAR-AC30FE',
  item_name = 'Strawberry',
  description = NULL,
  brand = 'Monin',
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'PRODUCE'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Fruit Mix') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 1000.0,
  yield_percent = 0.95,
  purchase_price_gross = 1151.0,
  purchase_price_net_vat = 1027.6786,
  unit_cost = 1.2116,
  last_purchase_cost = 1151.0,
  min_alert_level = 1000.0,
  current_stock = GREATEST(current_stock, 2000.0),
  grocery_note = COALESCE(NULL, grocery_note)
WHERE LOWER(name) = LOWER('Strawberry - Monin');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-94E9A3', 'Dark Chocolate - Monin', 'Dark Chocolate', NULL, 'Monin',
  'Syrup Depot',
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Syrup Depot') LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Sauce') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 1890.0, 1.0,
  650.0, 580.3571, 0.3071, 650.0,
  3780.0, 1890.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Dark Chocolate - Monin'));

UPDATE public.inventory_items
SET
  sku = 'BAR-94E9A3',
  item_name = 'Dark Chocolate',
  description = NULL,
  brand = 'Monin',
  supplier_name = 'Syrup Depot',
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER('Syrup Depot') LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Sauce') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 1890.0,
  yield_percent = 1.0,
  purchase_price_gross = 650.0,
  purchase_price_net_vat = 580.3571,
  unit_cost = 0.3071,
  last_purchase_cost = 650.0,
  min_alert_level = 1890.0,
  current_stock = GREATEST(current_stock, 3780.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Dark Chocolate - Monin');

INSERT INTO public.inventory_items (
  sku, name, item_name, description, brand, supplier_name, supplier_id,
  category, category_id, department, unit, purchase_unit, pack_size, yield_percent,
  purchase_price_gross, purchase_price_net_vat, unit_cost, last_purchase_cost,
  current_stock, min_alert_level, grocery_note
)
SELECT
  'BAR-A59659', 'Pink Salt', 'Pink Salt', NULL, NULL,
  NULL,
  (SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1),
  'SPIRITS_LIQUOR'::public.inventory_category,
  (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Other Bar Ingredients') LIMIT 1),
  'BAR'::public.inventory_department,
  'g', 'pack', 250.0, 1.0,
  145.0, 129.4643, 0.5179, 145.0,
  500.0, 250.0, '[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice'
WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items WHERE LOWER(name) = LOWER('Pink Salt'));

UPDATE public.inventory_items
SET
  sku = 'BAR-A59659',
  item_name = 'Pink Salt',
  description = NULL,
  brand = NULL,
  supplier_name = NULL,
  supplier_id = COALESCE((SELECT id FROM public.suppliers WHERE LOWER(name) = LOWER(NULL) LIMIT 1), supplier_id),
  category = 'SPIRITS_LIQUOR'::public.inventory_category,
  category_id = (SELECT id FROM public.inventory_categories WHERE LOWER(name) = LOWER('Other Bar Ingredients') LIMIT 1),
  department = 'BAR'::public.inventory_department,
  unit = 'g',
  pack_size = 250.0,
  yield_percent = 1.0,
  purchase_price_gross = 145.0,
  purchase_price_net_vat = 129.4643,
  unit_cost = 0.5179,
  last_purchase_cost = 145.0,
  min_alert_level = 250.0,
  current_stock = GREATEST(current_stock, 500.0),
  grocery_note = COALESCE('[ESTIMATED] PH Metro Manila baseline price — verify with supplier invoice', grocery_note)
WHERE LOWER(name) = LOWER('Pink Salt');

COMMIT;