import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Eye, Heart, Trash2 } from "lucide-react";

export const ContentLibrary: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [contents, setContents] = useState<any[]>([]);

  useEffect(() => {
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-2xl font-bold">Your Content Library</div>
      
      {contents.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-gray-600">No content uploaded yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contents.map((content) => (
            <Card key={content.id}>
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{content.title}</span>
                  <Button variant="ghost" size="sm">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                <div className="flex gap-4 mt-4 text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Eye className="w-4 h-4" /> {content.views}
                  </div>
                  <div className="flex items-center gap-1">
                    <Heart className="w-4 h-4" /> {content.likes}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
