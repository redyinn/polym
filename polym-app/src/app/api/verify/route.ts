import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { key } = await request.json();

    if (!key || typeof key !== "string") {
      return NextResponse.json({ valid: false, error: "No key provided" }, { status: 400 });
    }

    const trimmedKey = key.trim();

    // 1. Fallback for testing / manual offline keys (starts with POLYM-)
    if (trimmedKey.toUpperCase().startsWith("POLYM-") && trimmedKey.length >= 10) {
      return NextResponse.json({ valid: true, type: "manual" });
    }

    // 2. Real Gumroad License Validation
    const permalink = process.env.GUMROAD_PRODUCT_PERMALINK || "ljryek";
    if (permalink) {
      try {
        const resp = await fetch("https://api.gumroad.com/v2/licenses/verify", {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({ 
            product_permalink: permalink,
            license_key: trimmedKey 
          }).toString(),
        });

        const data = await resp.json();

        if (data.success && !data.purchase.refunded && !data.purchase.chargebacked) {
          return NextResponse.json({ valid: true, type: "gumroad", data });
        } else {
          return NextResponse.json({ valid: false, error: data.message || "Invalid license key" }, { status: 400 });
        }
      } catch (err) {
        console.error("Gumroad verification error:", err);
        return NextResponse.json({ valid: false, error: "Failed to verify key with provider" }, { status: 500 });
      }
    } else {
      // If Gumroad isn't configured, and it didn't match POLYM-, reject it
      return NextResponse.json({ valid: false, error: "Invalid license key" }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json({ valid: false, error: "Bad request" }, { status: 400 });
  }
}
