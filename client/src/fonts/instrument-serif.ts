import localFont from "next/font/local";

export const instrumentSerif = localFont({
  src: [
    { path: "./InstrumentSerif-Variable.woff2", weight: "400 900", style: "normal" },
    { path: "./InstrumentSerif-Italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-instrument-serif",
  display: "swap",
});
