import puppeteer from "puppeteer-core";

const LAUNCH_ARGS = ["--no-sandbox", "--disable-setuid-sandbox"];

export async function renderPdfBuffer(html: string, css: string) {
  const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
  if (!executablePath) {
    throw new Error("PUPPETEER_EXECUTABLE_PATH is not set");
  }

  const browser = await puppeteer.launch({
    executablePath,
    args: LAUNCH_ARGS,
  });

  try {
    const page = await browser.newPage();
    await page.setContent(
      `<!doctype html><html><head><meta charset="utf-8" /><style>${css}</style></head><body>${html}</body></html>`,
      { waitUntil: "networkidle0" },
    );

    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "12mm",
        bottom: "12mm",
        left: "10mm",
        right: "10mm",
      },
    });

    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

