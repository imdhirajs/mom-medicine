const BASE_URL = "https://api.retellai.com";

function headers() {
  return {
    Authorization: `Bearer ${process.env.RETELL_API_KEY}`,
    "Content-Type": "application/json",
  };
}

export async function createPhoneCall(opts: {
  fromNumber: string;
  toNumber: string;
  agentId: string;
  dynamicVariables: Record<string, string>;
}): Promise<{ call_id: string }> {
  const res = await fetch(`${BASE_URL}/v2/create-phone-call`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      from_number: opts.fromNumber,
      to_number: opts.toNumber,
      override_agent_id: opts.agentId,
      retell_llm_dynamic_variables: opts.dynamicVariables,
    }),
  });
  if (!res.ok) {
    throw new Error(`Retell create-phone-call failed: ${res.status} ${await res.text()}`);
  }
  return res.json();
}
