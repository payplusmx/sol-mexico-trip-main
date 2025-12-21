import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckCircle, Clock, AlertCircle, Upload } from "lucide-react";

interface VerificationFlowProps {
  creatorId: string;
}

type DocumentType = "passport" | "drivers_license" | "national_id" | "age_verification";

export const VerificationFlow: React.FC<VerificationFlowProps> = ({ creatorId }) => {
  const [selectedTab, setSelectedTab] = useState<DocumentType>("passport");
  const [uploading, setUploading] = useState(false);
  const [uploadedDocs, setUploadedDocs] = useState<Record<DocumentType, boolean>>({
    passport: false,
    drivers_license: false,
    national_id: false,
    age_verification: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const documentRequirements: Record<DocumentType, string> = {
    passport: "Valid passport with photo ID",
    drivers_license: "Valid driver's license",
    national_id: "National ID card",
    age_verification: "Age verification document",
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      setUploadedDocs(prev => ({ ...prev, [selectedTab]: true }));
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload");
    } finally {
      setUploading(false);
    }
  };

  const documentTypes: DocumentType[] = ["passport", "drivers_license", "national_id", "age_verification"];

  return (
    <div className="w-full max-w-4xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Identity Verification</CardTitle>
          <CardDescription>We need to verify your identity to ensure platform safety</CardDescription>
        </CardHeader>
      </Card>

      {success && (
        <Alert className="border-green-500 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">Document uploaded successfully!</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="pt-6">
          <Tabs value={selectedTab} onValueChange={(v) => setSelectedTab(v as DocumentType)}>
            <TabsList className="grid grid-cols-4 w-full">
              {documentTypes.map(docType => (
                <TabsTrigger key={docType} value={docType} className="flex items-center gap-2">
                  {uploadedDocs[docType] ?  (
                    <CheckCircle className="w-4 h-4 text-green-500" />
                  ) : (
                    <Clock className="w-4 h-4" />
                  )}
                </TabsTrigger>
              ))}
            </TabsList>

            {documentTypes.map(docType => (
              <TabsContent key={docType} value={docType} className="space-y-4">
                <div className="bg-gray-50 p-6 rounded-lg">
                  <h3 className="font-semibold mb-2">{documentRequirements[docType]}</h3>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf"
                      onChange={handleFileUpload}
                      disabled={uploading}
                      className="hidden"
                      id={`file-input-${docType}`}
                    />
                    <label htmlFor={`file-input-${docType}`} className="cursor-pointer">
                      <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                      <p className="font-medium">Click to upload</p>
                    </label>
                  </div>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      <Button className="w-full">Submit for Verification</Button>
    </div>
  );
};
