import { Suspense } from "react";
import { Checkout } from "./checkout";

export const metadata = { title: "Checkout | Cliploom" };

export default function CheckoutPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-12">
      <Suspense fallback={<p role="status">Loading your plan…</p>}>
        <Checkout />
      </Suspense>
    </main>
  );
}
