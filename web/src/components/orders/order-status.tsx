import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONES,
  type Order,
  type OrderStatus,
} from "@/types/orders";

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  return (
    <Badge variant={ORDER_STATUS_TONES[status]} className={className}>
      {ORDER_STATUS_LABELS[status]}
    </Badge>
  );
}

const STATUS_DOT: Record<OrderStatus, string> = {
  pending: "bg-instagram-yellow",
  processing: "bg-instagram-blue",
  delivered: "bg-instagram-green",
  rejected: "bg-instagram-yellow",
  refunded: "bg-instagram-red",
};

export function OrderTimeline({
  order,
  className,
}: {
  order: Order;
  className?: string;
}) {
  const entries = order.timeline.length
    ? order.timeline
    : [{ status: order.status, at: order.createdAt }];

  return (
    <ol className={cn("relative space-y-4 border-l border-border pl-5", className)}>
      {entries.map((entry, index) => {
        const last = index === entries.length - 1;
        return (
          <li key={`${entry.status}-${entry.at}-${index}`} className="relative">
            <span
              aria-hidden="true"
              className={cn(
                "absolute -left-[27px] top-1 size-3 rounded-full ring-4 ring-background",
                STATUS_DOT[entry.status],
              )}
            />
            <p
              className={cn(
                "text-sm font-semibold",
                !last && "text-muted-foreground",
              )}
            >
              {ORDER_STATUS_LABELS[entry.status]}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatDate(entry.at)}
            </p>
            {entry.note ? (
              <p className="mt-1 rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
                {entry.note}
              </p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
