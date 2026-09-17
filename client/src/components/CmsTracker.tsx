import { useEffect } from "react";
import { useLocation } from "wouter";
import { cmsApi } from "@/lib/cmsApi";
import { isOperatorPath } from "@shared/operator";

export default function CmsTracker() {
  const [location] = useLocation();

  useEffect(() => {
    if (isOperatorPath(location)) return;
    void cmsApi.collect(location, document.referrer);
  }, [location]);

  return null;
}
