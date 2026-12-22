import AddToCartButton from "@/components/cart/add-to-cart-button";
import ProductView from "@/components/product-view";
import { StandaloneProvider } from "@/components/providers/providers";
import RecommendationSlots from "@/components/recommendations/recommendation-slots";
import { fetchCoveoStaticState } from "@/lib/fetch-coveo-static-state";
import { Product } from "@coveo/headless-react/ssr-commerce";
import Image from "next/image";
import Link from "next/link";

interface ProductPageProps {
  searchParams: { [key: string]: string | string[] | undefined };
}

export default async function ProductPage({ searchParams }: ProductPageProps) {
  const rawId = searchParams.id;
  const productId = typeof rawId === "string" ? rawId.trim() : Array.isArray(rawId) ? rawId[0]?.trim() : "";

  let product: Product | null = null;

  if (productId) {
    try {
      const searchState = await fetchCoveoStaticState("searchEngineDefinition", {
        urlParameters: { q: productId },
      });
      const products = searchState.staticState.controllers.productList.state.products;
      product =
        products.find(
          (p) =>
            p.ec_product_id === productId ||
            p.permanentid === productId ||
            p.ec_product_id?.toLowerCase() === productId.toLowerCase(),
        ) || null;
    } catch (e) {
      console.error("Failed to fetch product from Coveo:", e);
    }
  }

  const { navigatorContext, staticState } = await fetchCoveoStaticState("standaloneEngineDefinition", {
    url: productId ? `/product?id=${encodeURIComponent(productId)}` : "/product",
  });

  // Handle missing or unknown product ID
  if (!productId || !product) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-gray-500 mb-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-8 h-8"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Product Not Found</h2>
          <p className="text-gray-600 mb-6">
            {productId
              ? `We couldn't find any product matching ID "${productId}". It may have been removed or the ID is incorrect.`
              : "No product ID was provided in the request."}
          </p>
          <Link
            href="/"
            className="inline-flex items-center px-6 py-3 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors shadow-sm"
          >
            ← Back to Store
          </Link>
        </div>
      </div>
    );
  }

  // Parse category hierarchy for breadcrumb
  let categories: string[] = [];
  if (Array.isArray(product.ec_category) && product.ec_category.length > 0) {
    // Find the deepest hierarchy string (e.g. 'A|B|C')
    const deepest = product.ec_category.reduce((a, b) => (b.length > a.length ? b : a), "");
    categories = deepest
      .split("|")
      .map((c) => c.trim())
      .filter(Boolean);
  } else if (product.ec_category && typeof (product.ec_category as unknown) === "string") {
    categories = (product.ec_category as unknown as string)
      .split("|")
      .map((c) => c.trim())
      .filter(Boolean);
  }

  // Promo price calculation
  const hasPromo =
    product.ec_promo_price !== null &&
    product.ec_promo_price !== undefined &&
    product.ec_promo_price < (product.ec_price ?? 0);

  const effectivePrice = hasPromo ? product.ec_promo_price! : (product.ec_price ?? 0);
  const primaryImage = product.ec_images?.[0];

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Standalone Provider for Analytics (productView) and Cart actions */}
      <StandaloneProvider navigatorContext={navigatorContext.marshal} staticState={staticState}>
        <ProductView
          productId={(product.ec_product_id ?? product.permanentid)!}
          name={product.ec_name ?? ""}
          price={effectivePrice}
        />

        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center text-sm text-gray-500 gap-1.5">
          <Link href="/" className="hover:text-blue-600 transition-colors font-medium">
            Home
          </Link>
          {categories.map((cat, idx) => (
            <span key={idx} className="flex items-center gap-1.5">
              <span>/</span>
              <span className="hover:text-gray-700">{cat}</span>
            </span>
          ))}
          <span>/</span>
          <span className="font-semibold text-gray-900 line-clamp-1 max-w-md">{product.ec_name}</span>
        </nav>

        {/* Main Product Details Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 bg-white rounded-2xl border border-gray-200 p-6 md:p-8 shadow-sm">
          {/* Product Image Column */}
          <div className="flex items-center justify-center bg-gray-50 rounded-xl p-6 border border-gray-100 min-h-[350px] md:min-h-[450px]">
            {primaryImage ? (
              <Image
                src={primaryImage}
                alt={product.ec_name || "Product Image"}
                width={500}
                height={500}
                priority
                className="object-contain max-h-[450px] w-full hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <div className="text-gray-400 text-center py-20">No image available</div>
            )}
          </div>

          {/* Product Details Column */}
          <div className="flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              {/* Brand Tag */}
              {product.ec_brand && (
                <div className="inline-block px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold tracking-wider uppercase rounded-full">
                  {product.ec_brand}
                </div>
              )}

              {/* Product Title */}
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 leading-tight">
                {product.ec_name}
              </h1>

              {/* Product SKU / ID */}
              <p className="text-xs text-gray-500 font-mono">SKU: {product.ec_product_id || product.permanentid}</p>

              {/* Price Section */}
              <div className="flex items-baseline gap-3 pt-2">
                {hasPromo ? (
                  <>
                    <span className="text-3xl sm:text-4xl font-extrabold text-red-600">
                      ${product.ec_promo_price?.toFixed(2)}
                    </span>
                    <span className="text-xl text-gray-400 line-through">${product.ec_price?.toFixed(2)}</span>
                    <span className="px-2.5 py-0.5 text-xs font-bold bg-red-100 text-red-700 rounded-full">
                      SAVE ${(product.ec_price! - product.ec_promo_price!).toFixed(2)}
                    </span>
                  </>
                ) : (
                  <span className="text-3xl sm:text-4xl font-extrabold text-gray-900">
                    ${product.ec_price?.toFixed(2)}
                  </span>
                )}
              </div>

              {/* Description */}
              {product.ec_description && (
                <div className="pt-4 border-t border-gray-100">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500 mb-2">Description</h2>
                  <p className="text-gray-700 leading-relaxed text-base">{product.ec_description}</p>
                </div>
              )}
            </div>

            {/* Actions (Add to Cart) */}
            <div className="pt-6 border-t border-gray-100">
              <AddToCartButton product={product} size="large" />
            </div>
          </div>
        </div>

        {/* Product Recommendations Carousel */}
        <div className="mt-12">
          <RecommendationSlots
            slots={["viewedTogetherPdp"]}
            url="/product"
            productId={(product.ec_product_id ?? product.permanentid)!}
          />
        </div>
      </StandaloneProvider>
    </div>
  );
}

export const dynamic = "force-dynamic";
