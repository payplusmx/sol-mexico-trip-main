import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Check, AlertCircle } from "lucide-react";

interface SubscriptionPlansProps {
  creatorId: string;
  subscriberId?: string;
  onSubscribe?: (planId: string) => Promise<void>;
}

export const SubscriptionPlans: React.FC<SubscriptionPlansProps> = ({
  creatorId,
  subscriberId,
  onSubscribe,
}) => {
  const [loading, setLoading] = useState(true);
  const [subscribingTo, setSubscribingTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Load plans
    setLoading(false);
  }, [creatorId]);

  const handleSubscribe = async (planId: string) => {
    if (! subscriberId) {
      setError("You must be logged in to subscribe");
      return;
    }

    setSubscribingTo(planId);
    try {
      await onSubscribe?.(planId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to subscribe");
    } finally {
      setSubscribingTo(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Plan Cards would go here */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="text-lg">Basic Plan</CardTitle>
          </CardHeader>
          <CardContent className="flex-1">
            <div className="text-3xl font-bold mb-2">$9.99</div>
            <p className="text-sm text-gray-600 mb-4">per month</p>
            <Button className="w-full">Subscribe Now</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

