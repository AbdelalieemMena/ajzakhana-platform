import { useEffect } from "react";
import { useLocation } from "wouter";
import { cmsApi } from "@/lib/cmsApi";

export default function CmsTracker() {
  const [location] = useLocation();

  useEffect(() => {
    if (location.startsWith("/studio")) return;
    void cmsApi.collect(location, document.referrer);
  }, [location]);

  return null;
}
