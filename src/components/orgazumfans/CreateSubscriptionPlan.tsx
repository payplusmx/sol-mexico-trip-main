import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Plus, X, CheckCircle, AlertCircle } from "lucide-react";

const planSchema = z.object({
  name: z.string(). min(3).max(100),
  description: z.string().max(500),
  price: z.number().min(0.99).max(999.99),
  tier: z.enum(["free", "basic", "premium", "vip"]),
  billingCycle: z.enum(["monthly", "quarterly", "yearly"]),
  benefits: z.array(z.string().min(1)). min(1),
  customContent: z.boolean(). default(false),
  messagingAccess: z.boolean().default(true),
  exclusiveAccess: z.boolean().default(true),
});

type PlanFormData = z.infer<typeof planSchema>;

interface CreateSubscriptionPlanProps {
  creatorId: string;
  onSuccess?: () => void;
}

export const CreateSubscriptionPlan: React.FC<CreateSubscriptionPlanProps> = ({ creatorId, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [benefits, setBenefits] = useState<string[]>([""]);

  const { register, handleSubmit, formState: { errors }, watch } = useForm<PlanFormData>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      name: "",
      description: "",
      price: 9.99,
      tier: "basic",
      billingCycle: "monthly",
      benefits: [""],
      customContent: false,
      messagingAccess: true,
      exclusiveAccess: true,
    },
  });

  const price = watch("price");
  const billingCycle = watch("billingCycle");

  const calculateMonthlyValue = () => {
    switch (billingCycle) {
      case "quarterly":
        return (price / 3). toFixed(2);
      case "yearly":
        return (price / 12). toFixed(2);
      default:
        return price.toFixed(2);
    }
  };

  const onSubmit = async (data: PlanFormData) => {
    setLoading(true);
    setError(null);

    try {
      // await subscriptionService.createPlan({... data, creatorId, currency: "USD"});
      setSuccess(true);
      onSuccess?.();
      setTimeout(() => setSuccess(false), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create plan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl space-y-6">
      {success && (
        <Alert className="border-green-500 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">Plan created successfully!</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Create Subscription Plan</CardTitle>
          <CardDescription>Set up a new subscription tier for your fans</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Plan Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Plan Name *</label>
                  <Input {... register("name")} placeholder="e.g., Exclusive Access" disabled={loading} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Tier *</label>
                  <select {... register("tier")} className="w-full px-3 py-2 border rounded-md" disabled={loading}>
                    <option value="free">Free</option>
                    <option value="basic">Basic</option>
                    <option value="premium">Premium</option>
                    <option value="vip">VIP</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Price *</label>
                <div className="flex items-center gap-2">
                  <span>$</span>
                  <Input type="number" step="0.01" {...register("price", { valueAsNumber: true })} disabled={loading} />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Features</h3>
              <label className="flex items-center gap-3">
                <Checkbox {...register("messagingAccess")} disabled={loading} />
                <span className="text-sm">Direct messaging access</span>
              </label>
              <label className="flex items-center gap-3">
                <Checkbox {... register("exclusiveAccess")} disabled={loading} />
                <span className="text-sm">Exclusive content access</span>
              </label>
              <label className="flex items-center gap-3">
                <Checkbox {...register("customContent")} disabled={loading} />
                <span className="text-sm">Custom content requests</span>
              </label>
            </div>

            <Button type="submit" className="w-full" disabled={loading} size="lg">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {loading ? "Creating Plan..." : "Create Subscription Plan"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
