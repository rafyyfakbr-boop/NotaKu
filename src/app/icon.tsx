import { ImageResponse } from "next/og";

export const size = {
  width: 512,
  height: 512,
};

export const contentType = "image/png";

export default function Icon() {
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
          borderRadius: 96,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 280,
            height: 330,
            backgroundColor: "#FFFFFF",
            borderRadius: 28,
            padding: 36,
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 20,
            }}
          >
            <div
              style={{
                width: "65%",
                height: 24,
                backgroundColor: "#111827",
                borderRadius: 8,
              }}
            />
            <div
              style={{
                width: "100%",
                height: 4,
                backgroundColor: "#E5E7EB",
              }}
            />
            <div
              style={{
                width: "100%",
                height: 18,
                backgroundColor: "#9CA3AF",
                borderRadius: 6,
              }}
            />
            <div
              style={{
                width: "85%",
                height: 18,
                backgroundColor: "#9CA3AF",
                borderRadius: 6,
              }}
            />
            <div
              style={{
                width: "92%",
                height: 18,
                backgroundColor: "#9CA3AF",
                borderRadius: 6,
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderTop: "4px dashed #D1D5DB",
              paddingTop: 20,
            }}
          >
            <div
              style={{
                width: 84,
                height: 24,
                backgroundColor: "#16A34A",
                borderRadius: 6,
              }}
            />
            <div
              style={{
                width: 96,
                height: 24,
                backgroundColor: "#111827",
                borderRadius: 6,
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

