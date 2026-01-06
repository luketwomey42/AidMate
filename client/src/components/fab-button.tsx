import { Button } from "@/components/ui/button";
import { Stethoscope } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface FABButtonProps {
  onClick: () => void;
  notificationCount?: number;
}

export function FABButton({ onClick, notificationCount = 0 }: FABButtonProps) {
  return (
    <div className="fixed bottom-6 right-6 z-30">
      <Button
        size="lg"
        className="w-14 h-14 rounded-full shadow-lg relative"
        onClick={onClick}
        data-testid="button-fab-open"
      >
        <Stethoscope className="w-6 h-6" />
        {notificationCount > 0 && (
          <Badge
            variant="destructive"
            className="absolute -top-1 -right-1 w-5 h-5 p-0 flex items-center justify-center text-xs"
          >
            {notificationCount}
          </Badge>
        )}
      </Button>
    </div>
  );
}
