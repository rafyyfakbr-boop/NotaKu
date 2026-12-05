import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#16A34A",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 104,
            height: 120,
            backgroundColor: "#FFFFFF",
            borderRadius: 12,
            padding: 14,
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div
              style={{
                width: "65%",
                height: 10,
                backgroundColor: "#111827",
                borderRadius: 4,
              }}
            />
            <div
              style={{
                width: "100%",
                height: 7,
                backgroundColor: "#9CA3AF",
                borderRadius: 3,
              }}
            />
            <div
              style={{
                width: "80%",
                height: 7,
                backgroundColor: "#9CA3AF",
                borderRadius: 3,
              }}
            />
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              borderTop: "2px dashed #D1D5DB",
              paddingTop: 8,
            }}
          >
            <div
              style={{
                width: 30,
                height: 9,
                backgroundColor: "#16A34A",
                borderRadius: 3,
              }}
            />
            <div
              style={{
                width: 34,
                height: 9,
                backgroundColor: "#111827",
                borderRadius: 3,
              }}
            />
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

