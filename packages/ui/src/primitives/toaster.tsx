import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@ui-sdk/react/toast";
import {
  CircleAlertIcon,
  CircleCheckIcon,
  InfoIcon,
  LoaderCircleIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react";
import { buttonVariants } from "../variants/button";

export { toast } from "@ui-sdk/react/toast";

export function Toaster() {
  return (
    <ToastRegion side="top" align="end" className="toast-region">
      {() => (
        <Toast className="toast grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2.5 gap-y-0.5 rounded-xl bg-popover px-3.5 py-3 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10">
          <span className="row-span-2 mt-0.5 [&_svg]:size-4">
            <CircleCheckIcon
              data-show="success"
              aria-hidden="true"
              className="text-status-success"
            />
            <CircleAlertIcon
              data-show="error"
              aria-hidden="true"
              className="text-destructive"
            />
            <TriangleAlertIcon
              data-show="warning"
              aria-hidden="true"
              className="text-status-warning"
            />
            <LoaderCircleIcon
              data-show="loading"
              aria-hidden="true"
              className="animate-spin text-muted-foreground"
            />
            <InfoIcon
              data-show="info"
              aria-hidden="true"
              className="text-primary"
            />
            <InfoIcon
              data-show="default"
              aria-hidden="true"
              className="text-muted-foreground"
            />
          </span>
          <ToastTitle className="font-medium" />
          <ToastClose
            aria-label="Dismiss"
            className={buttonVariants({
              variant: "muted",
              size: "icon-xs",
              className: "row-span-2 -mr-1",
            })}
          >
            <XIcon aria-hidden="true" />
          </ToastClose>
          <ToastDescription className="col-start-2 text-muted-foreground empty:hidden" />
        </Toast>
      )}
    </ToastRegion>
  );
}
