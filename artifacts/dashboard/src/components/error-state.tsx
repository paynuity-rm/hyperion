import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface ErrorStateProps {
  onRetry?: () => void;
  inline?: boolean;
}

export function ErrorState({ onRetry, inline = false }: ErrorStateProps) {
  const content = (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
      <div className="rounded-full bg-red-100/50 p-3 mb-4 dark:bg-red-900/20">
        <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
      </div>
      <h3 className="text-lg font-medium text-foreground mb-2">
        There was an error — please see your administrator or try again later.
      </h3>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" className="mt-4">
          <RefreshCw className="w-4 h-4 mr-2" />
          Retry
        </Button>
      )}
    </div>
  );

  if (inline) {
    return content;
  }

  return (
    <Card className="w-full">
      <CardContent className="p-0">
        {content}
      </CardContent>
    </Card>
  );
}
