import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import {
  Utensils,
  Plus,
  Layers,
  Sliders,
  FolderPlus,
  Search,
  FileSpreadsheet,
} from 'lucide-react-native';
import { toast } from '@/features/shared/toast/useToastStore';
import type { ProductAdmin } from '../../data/admin.api';
import { exportMenuCatalogToExcel } from '../../utils/readingExcelExport';
import { MenuItemModal } from './menu/MenuItemModal';
import { CategoryModal } from './menu/CategoryModal';
import { ModifierGroupModal } from './menu/ModifierGroupModal';
import { RecipeBomModal } from './menu/RecipeBomModal';
import { ProductCatalogRow } from './menu/ProductCatalogRow';
import { RecipeBomCostingTab } from './menu/RecipeBomCostingTab';
import { CategoryListTab } from './menu/CategoryListTab';
import { ModifierGroupListTab } from './menu/ModifierGroupListTab';
import { AdminInput } from '../components/AdminInput';
import { FEATURE_FLAGS, PosDropdown, PosDropdownOption } from '@/features/shared';
import { useAdminRecipesController, type MenuTab } from './menu/useAdminRecipesController';

interface AdminRecipesViewProps {
  products: ProductAdmin[];
  onRefresh: () => void;
}

export const AdminRecipesView: React.FC<AdminRecipesViewProps> = ({ products, onRefresh }) => {
  const {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    selectedCategoryFilter,
    setSelectedCategoryFilter,
    displayProducts,
    filteredProducts,
    categories,
    modifierGroups,
    inventoryItems,
    isProductModalOpen,
    setIsProductModalOpen,
    editingProduct,
    setEditingProduct,
    isCategoryModalOpen,
    setIsCategoryModalOpen,
    editingCategory,
    setEditingCategory,
    isModifierModalOpen,
    setIsModifierModalOpen,
    editingModifierGroup,
    setEditingModifierGroup,
    isBomModalOpen,
    setIsBomModalOpen,
    bomProduct,
    setBomProduct,
    handleRefreshAll,
    handleToggleAuto86,
    handleDeleteProduct,
    handleDeleteCategory,
    handleDeleteModifierGroup,
  } = useAdminRecipesController(products, onRefresh);

  const menuTabOptions: PosDropdownOption<MenuTab>[] = [
    {
      value: 'items',
      label: 'Menu Items',
      badge: displayProducts.length,
      icon: Utensils,
      description: 'Active menu catalog, pricing, and Auto-86 availability',
    },
    {
      value: 'categories',
      label: 'Categories',
      badge: categories.length,
      icon: FolderPlus,
      description: 'Menu category hierarchy and KDS station routing',
    },
    {
      value: 'modifiers',
      label: 'Modifier Groups',
      badge: modifierGroups.length,
      icon: Sliders,
      description: 'Add-ons, milk options, doneness, and price deltas',
    },
    {
      value: 'bom',
      label: FEATURE_FLAGS.COSTING_ENABLED ? 'Recipe BOM & Costing' : 'Recipe BOM & Depletion',
      icon: Layers,
      description: FEATURE_FLAGS.COSTING_ENABLED
        ? 'Bill of Materials ingredient depletion & live COGS'
        : 'Bill of Materials ingredient depletion mapping',
    },
  ];

  const categoryFilterOptions: PosDropdownOption<string>[] = [
    { value: 'ALL', label: 'All Categories', badge: displayProducts.length, icon: Layers },
    ...categories.map((c) => ({
      value: c.id,
      label: c.name,
    })),
  ];

  return (
    <ScrollView
      className="flex-1 bg-[#EAE6DA] p-4 sm:p-6 lg:p-8"
      showsVerticalScrollIndicator={false}
    >
      <View className="w-full max-w-[1440px] mx-auto">
        {/* Page Header & View Dropdown */}
        <View className="mb-5 flex-col md:flex-row md:items-center justify-between gap-3">
          <Text className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
            Menu Catalog
          </Text>

          <View className="flex-row items-center gap-2 flex-wrap">
            <PosDropdown
              options={menuTabOptions}
              value={activeTab}
              onChange={setActiveTab}
              prefixLabel="View:"
              sheetTitle="Select Menu Catalog Section"
              className="flex-1 sm:flex-initial min-w-[195px]"
            />

            <Pressable
              onPress={async () => {
                try {
                  await exportMenuCatalogToExcel(displayProducts);
                  toast.success('Recipe BOM & costing exported to Excel (.xlsx)', {
                    title: 'Excel Export Ready',
                  });
                } catch (err) {
                  console.error('[AdminRecipesView] Export error:', err);
                  toast.error('Failed to export recipe spreadsheet', { title: 'Export Error' });
                }
              }}
              className="min-h-[48px] flex-row items-center justify-center rounded-xl border border-[#E2DED6] bg-[#F5F3EB] px-4 active:bg-[#F5F3EB]"
              accessibilityLabel="Export Recipe Catalog & BOM to Excel"
            >
              <FileSpreadsheet size={18} color="#810021" />
              <Text className="ml-2 text-base font-bold text-[#1A1617]">Export</Text>
            </Pressable>

            {activeTab === 'items' && (
              <Pressable
                onPress={() => {
                  setEditingProduct(null);
                  setIsProductModalOpen(true);
                }}
                className="min-h-[48px] flex-row items-center justify-center rounded-xl bg-[#810021] px-4 active:bg-[#600018] w-full sm:w-auto"
              >
                <Plus size={18} color="#F5F3EB" />
                <Text className="ml-2 text-base font-bold text-white">Add Item</Text>
              </Pressable>
            )}

            {activeTab === 'categories' && (
              <Pressable
                onPress={() => {
                  setEditingCategory(null);
                  setIsCategoryModalOpen(true);
                }}
                className="min-h-[48px] flex-row items-center justify-center rounded-xl bg-[#810021] px-4 active:bg-[#600018] w-full sm:w-auto"
              >
                <FolderPlus size={18} color="#F5F3EB" />
                <Text className="ml-2 text-base font-bold text-white">Add Category</Text>
              </Pressable>
            )}

            {activeTab === 'modifiers' && (
              <Pressable
                onPress={() => {
                  setEditingModifierGroup(null);
                  setIsModifierModalOpen(true);
                }}
                className="min-h-[48px] flex-row items-center justify-center rounded-xl bg-[#810021] px-4 active:bg-[#600018] w-full sm:w-auto"
              >
                <Sliders size={18} color="#F5F3EB" />
                <Text className="ml-2 text-base font-bold text-white">Add Group</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* TAB 1: MENU ITEMS */}
        {activeTab === 'items' && (
          <View className="space-y-4">
            <View className="flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <View className="w-full sm:flex-1">
                <AdminInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search products by name or category..."
                  leftElement={<Search size={20} color="#78716c" />}
                />
              </View>

              <PosDropdown
                options={categoryFilterOptions}
                value={selectedCategoryFilter}
                onChange={setSelectedCategoryFilter}
                sheetTitle="Filter Products by Category"
                className="w-full sm:w-64"
              />
            </View>

            <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-3.5 sm:p-5 lg:p-6">
              {filteredProducts.length === 0 ? (
                <View className="py-12 items-center justify-center">
                  <Utensils size={36} color="#a8a29e" />
                  <Text className="mt-2 text-base text-stone-500">
                    No menu products match the selected criteria.
                  </Text>
                </View>
              ) : (
                <View className="space-y-2.5">
                  {filteredProducts.map((prod) => (
                    <ProductCatalogRow
                      key={prod.id}
                      prod={prod}
                      onToggleAuto86={handleToggleAuto86}
                      onOpenBom={(p) => {
                        setBomProduct(p);
                        setIsBomModalOpen(true);
                      }}
                      onEdit={(p) => {
                        setEditingProduct(p);
                        setIsProductModalOpen(true);
                      }}
                      onDelete={handleDeleteProduct}
                    />
                  ))}
                </View>
              )}
            </View>
          </View>
        )}

        {/* TAB 2: CATEGORIES */}
        {activeTab === 'categories' && (
          <CategoryListTab
            categories={categories}
            products={products}
            onEditCategory={(cat) => {
              setEditingCategory(cat);
              setIsCategoryModalOpen(true);
            }}
            onDeleteCategory={handleDeleteCategory}
          />
        )}

        {/* TAB 3: MODIFIER GROUPS */}
        {activeTab === 'modifiers' && (
          <ModifierGroupListTab
            modifierGroups={modifierGroups}
            onEditGroup={(group) => {
              setEditingModifierGroup(group);
              setIsModifierModalOpen(true);
            }}
            onDeleteGroup={handleDeleteModifierGroup}
          />
        )}

        {/* TAB 4: RECIPE BOM & COSTING */}
        {activeTab === 'bom' && (
          <RecipeBomCostingTab
            products={displayProducts}
            onConfigureRecipe={(prod) => {
              setBomProduct(prod);
              setIsBomModalOpen(true);
            }}
          />
        )}

        {/* MODALS */}
        <MenuItemModal
          visible={isProductModalOpen}
          onClose={() => setIsProductModalOpen(false)}
          onSuccess={handleRefreshAll}
          product={editingProduct}
          categories={categories}
          onDelete={handleDeleteProduct}
        />

        <CategoryModal
          visible={isCategoryModalOpen}
          onClose={() => setIsCategoryModalOpen(false)}
          onSuccess={handleRefreshAll}
          category={editingCategory}
        />

        <ModifierGroupModal
          visible={isModifierModalOpen}
          onClose={() => setIsModifierModalOpen(false)}
          onSuccess={handleRefreshAll}
          group={editingModifierGroup}
          inventoryItems={inventoryItems}
        />

        <RecipeBomModal
          visible={isBomModalOpen}
          onClose={() => setIsBomModalOpen(false)}
          onSuccess={handleRefreshAll}
          product={bomProduct}
          inventoryItems={inventoryItems}
        />
      </View>
    </ScrollView>
  );
};
