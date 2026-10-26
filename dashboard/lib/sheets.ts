import { JWT } from "google-auth-library";

// Live sync to Google Sheets, via a dedicated service account (separate from
// any user's personal Google login). The Sheet is written as an append-only
// event log -- one row per webhook/cron event -- mirroring the Blob event
// store, so there is never a read-modify-write race here either.

let client: JWT | null = null;

function getClient(): JWT {
  if (!client) {
    client = new JWT({
      email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key: (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
  }
  return client;
}

export async function appendSheetRow(values: (string | number)[]): Promise<void> {
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  if (!spreadsheetId) return; // sheet sync not configured; no-op

  const auth = getClient();
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A:K:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

  await auth.request({
    url,
    method: "POST",
    data: { values: [values] },
  });
}

export function nowIST(): string {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().replace("T", " ").slice(0, 16) + " IST";
}
