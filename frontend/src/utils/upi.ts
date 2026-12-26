function toAsciiSafe(value: string, fallback: string): string {
  const cleaned = value.replace(/[^\x20-\x7E]/g, "").replace(/\s+/g, " ").trim();
  return cleaned || fallback;
}

export function isMobileDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
}

export function buildUpiLink(
  upiId: string | { upiId?: string; payeeName?: string; amount?: number; note?: string },
  payeeName?: string,
  amount?: number,
  note = "Sadasya Nondani"
): string {
  let id = "";
  let name = "";
  let amtVal = 0;
  let noteVal = note;

  if (typeof upiId === "object" && upiId !== null) {
    id = upiId.upiId || "";
    name = upiId.payeeName || "";
    amtVal = typeof upiId.amount === "number" ? upiId.amount : Number(upiId.amount || 0);
    noteVal = upiId.note || note;
  } else {
    id = upiId || "";
    name = payeeName || "";
    amtVal = typeof amount === "number" ? amount : Number(amount || 0);
  }

  const safeName = toAsciiSafe(name, "Sevabhavi Sanstha");
  const safeNote = toAsciiSafe(noteVal, "Payment");

  const paramsObj: Record<string, string> = {
    pa: id.trim(),
    pn: safeName,
    cu: "INR",
    tn: safeNote,
  };

  if (!isNaN(amtVal) && amtVal > 0) {
    paramsObj.am = amtVal.toFixed(2);
  }

  const params = new URLSearchParams(paramsObj);
  return `upi://pay?${params.toString()}`;
}

