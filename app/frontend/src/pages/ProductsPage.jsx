import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageX, ShoppingBag } from 'lucide-react';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import ProductCard from '../components/product/ProductCard';
import ProductFilter from '../components/product/ProductFilter';
import Pagination from '../components/common/Pagination';
import LoadingSpinner from '../components/common/LoadingSpinner';

const ProductsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filter States initialized from URL search params
  const search = searchParams.get('search') || '';
  const categoryId = searchParams.get('category_id') || '';
  const minPrice = searchParams.get('min_price') || '';
  const maxPrice = searchParams.get('max_price') || '';
  const sortBy = searchParams.get('sort_by') || 'newest';
  const inStock = searchParams.get('in_stock') === 'true';
  const page = parseInt(searchParams.get('page') || '1', 10);

  // Load Categories on Mount
  useEffect(() => {
    categoryService.getCategories().then(setCategories).catch(console.error);
  }, []);

  // Fetch Products whenever search params change
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params = {
          page,
          limit: 12,
          sort_by: sortBy,
        };
        if (search) params.search = search;
        if (categoryId) params.category_id = categoryId;
        if (minPrice) params.min_price = minPrice;
        if (maxPrice) params.max_price = maxPrice;
        if (inStock) params.in_stock = true;

        const data = await productService.getProducts(params);
        setProducts(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.total_pages || 1);
      } catch (err) {
        console.error('Failed to fetch products:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [searchParams]);

  const updateParam = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (value === null || value === '' || value === undefined) {
      newParams.delete(key);
    } else {
      newParams.set(key, value);
    }
    // Reset to page 1 on filter changes
    if (key !== 'page') {
      newParams.set('page', '1');
    }
    setSearchParams(newParams);
  };

  const handlePriceChange = (type, val) => {
    if (type === 'min') updateParam('min_price', val);
    if (type === 'max') updateParam('max_price', val);
  };

  const handleResetFilters = () => {
    setSearchParams({});
  };

  return (
    <div className="main-content" style={{ paddingTop: '1.5rem' }}>
      <div className="container">
        {/* Page Header */}
        <div style={{ marginBottom: '1.5rem' }}>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
            {search ? `Search results for "${search}"` : 'All Products'}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Showing {products.length} of {total} products
          </p>
        </div>

        {/* Layout: Filters Sidebar + Products Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '260px 1fr',
            gap: '2rem',
            alignItems: 'start',
          }}
        >
          {/* Sidebar Filters */}
          <aside>
            <ProductFilter
              categories={categories}
              selectedCategory={categoryId}
              onCategoryChange={(val) => updateParam('category_id', val)}
              minPrice={minPrice}
              maxPrice={maxPrice}
              onPriceChange={handlePriceChange}
              sortBy={sortBy}
              onSortChange={(val) => updateParam('sort_by', val)}
              inStockOnly={inStock}
              onStockToggle={(val) => updateParam('in_stock', val ? 'true' : '')}
              onResetFilters={handleResetFilters}
            />
          </aside>

          {/* Main Grid Area */}
          <main>
            {loading ? (
              <LoadingSpinner text="Finding products..." />
            ) : products.length === 0 ? (
              <div
                className="card"
                style={{
                  textAlign: 'center',
                  padding: '3.5rem 1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '1rem',
                }}
              >
                <PackageX size={48} color="var(--text-muted)" />
                <h3 style={{ fontSize: '1.25rem' }}>No products found</h3>
                <p style={{ color: 'var(--text-muted)', maxWidth: '400px', fontSize: '0.9rem' }}>
                  We couldn't find any products matching your search and filter criteria. Try adjusting your filters.
                </p>
                <button onClick={handleResetFilters} className="btn btn-primary btn-sm">
                  Clear All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="product-grid">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {/* Pagination */}
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={(p) => updateParam('page', p.toString())}
                />
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;
