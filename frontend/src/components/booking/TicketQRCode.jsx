import { useEffect, useState } from "react";
import { QrCode } from "lucide-react";
import QRCode from "qrcode";

function TicketQRCode({ qrCode, payload, ticketNumber = "", size = 144 }) {
  const [generatedUrl, setGeneratedUrl] = useState("");

  useEffect(() => {
    if (qrCode || !payload) {
      return undefined;
    }

    let cancelled = false;
    const text = typeof payload === "string" ? payload : JSON.stringify(payload);

    QRCode.toDataURL(text, { width: size * 2, margin: 1 })
      .then((url) => {
        if (!cancelled) {
          setGeneratedUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setGeneratedUrl("");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [qrCode, payload, size]);

  const src = qrCode || generatedUrl;

  if (!src) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-md border border-[#DDDDDD] bg-[#FFFFFF] text-[#666666]"
      >
        <QrCode className="h-12 w-12" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`QR code for ticket ${ticketNumber}`}
      style={{ width: size, height: size }}
      className="rounded-md border border-[#DDDDDD] bg-[#FFFFFF] p-1.5 shadow-xs"
    />
  );
}

export default TicketQRCode;
