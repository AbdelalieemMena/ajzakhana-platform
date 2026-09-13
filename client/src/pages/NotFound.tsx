import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Home } from "lucide-react";
import { useLocation } from "wouter";

export default function NotFound() {
  const [, setLocation] = useLocation();

  const handleGoHome = () => {
    setLocation("/");
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#fff3e5] text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5]">
      <Card className="w-full max-w-lg mx-4 shadow-lg border-0 bg-[#ead9dd] backdrop-blur-sm dark:bg-[#5b334f]">
        <CardContent className="pt-8 pb-8 text-center">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="absolute inset-0 bg-red-100 rounded-full animate-pulse" />
              <AlertCircle className="relative h-16 w-16 text-red-500" />
            </div>
          </div>

          <h1 className="text-4xl font-bold text-[#371931] dark:text-[#fff3e5] mb-2">404</h1>

          <h2 className="text-xl font-semibold text-[#371931] dark:text-[#fff3e5] mb-4">
            الصفحة غير موجودة
          </h2>

          <p className="text-[#705466] dark:text-[#ead9dd] mb-8 leading-relaxed">
            الصفحة التي تبحث عنها ليست هنا.
            <br />
            ربما نُقلت أو لم تعد موجودة.
          </p>

          <div
            id="not-found-button-group"
            className="flex flex-col sm:flex-row gap-3 justify-center"
          >
            <Button
              onClick={handleGoHome}
              className="bg-[#371931] hover:bg-[#5b334f] text-[#fff3e5] px-6 py-2.5 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg dark:bg-[#9b7b3d] dark:text-[#371931]"
            >
              <Home className="w-4 h-4 mr-2" />
              الرئيسية
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
