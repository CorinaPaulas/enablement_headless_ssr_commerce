import { Product, ProductList, Recommendations } from "@coveo/headless-react/ssr-commerce";
import Image from "next/image";
import { useRouter } from "next/navigation";
import AddToCartButton from "./cart/add-to-cart-button";

export interface ProductButtonWithImageProps {
  methods: Omit<Recommendations, "state" | "subscribe"> | Omit<ProductList, "state" | "subscribe"> | undefined;
  product: Product;
  /** Smaller card for carousels: shorter image, no description. */
  compact?: boolean;
}

export default function ProductButtonWithImage({ methods, product, compact = false }: ProductButtonWithImageProps) {
  const router = useRouter();

  const onProductClick = (product: Product) => {
    methods?.interactiveProduct({ options: { product } }).select();
    const productId = product.ec_product_id ?? product.permanentid ?? "";
    router.push(`/product?id=${encodeURIComponent(productId)}`);
  };

  return (
    <div
      key={product.ec_product_id}
      className="rounded-lg shadow-md overflow-hidden flex flex-col h-full border border-gray-200 hover:shadow-lg transition-shadow cursor-pointer"
    >
      {/* Product image section */}
      <div className="relative overflow-hidden bg-gray-50 p-2 flex justify-center">
        <button disabled={!methods} onClick={() => onProductClick(product)} className="w-full cursor-pointer">
          <Image
            src={product.ec_images[0]}
            alt={product.ec_name!}
            width={250}
            height={250}
            className={`object-contain w-full ${compact ? "h-28" : "h-48"}`}
          />
        </button>
      </div>

      {/* Product info section */}
      <div className={`flex-grow flex flex-col ${compact ? "p-3" : "p-4"}`}>
        {/* Product name */}
        <h3 className={`font-semibold mb-1 line-clamp-2 ${compact ? "text-sm" : "text-lg"}`}>
          {product.ec_name} <span className="text-sm text-gray-600">({product.ec_brand})</span>
        </h3>

        {/* Product description */}
        {!compact && product.ec_description && (
          <p className="text-sm text-gray-600 mb-3 line-clamp-5">{product.ec_description}</p>
        )}

        {/* Price and add to cart section */}
        <div
          className={`mt-auto border-t ${compact ? "pt-2" : "pt-3"} border-gray-100 flex justify-between items-center`}
        >
          <span className={`font-bold text-blue-900 ${compact ? "text-sm" : "text-lg"}`}>${product.ec_price}</span>
          <AddToCartButton product={product} methods={methods} />
        </div>
      </div>
    </div>
  );
}
