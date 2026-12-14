import { Spinner } from "@/components/ui/spinner";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="grid flex-1 place-items-center py-32">
      <Spinner className="size-6 text-foreground" />
    </div>
  );
}
