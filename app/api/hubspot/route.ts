import { NextRequest } from 'next/server'

export const runtime = 'edge'

// Log a BD session conversation as a HubSpot note + optionally create/find contact
export async function POST(req: NextRequest) {
  try {
    const { contactEmail, contactName, company, sessionLabel, summary, roleId, taskType, messages } = await req.json()

    const apiKey = req.headers.get('x-hubspot-key') || process.env.HUBSPOT_API_KEY

    if (!apiKey) {
      return Response.json({ noKey: true, message: 'No HubSpot API key configured' })
    }

    const baseUrl = 'https://api.hubapi.com'
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    }

    let contactId: string | null = null

    // 1. Search for existing contact by email (if provided)
    if (contactEmail) {
      try {
        const searchRes = await fetch(`${baseUrl}/crm/v3/objects/contacts/search`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            filterGroups: [{
              filters: [{ propertyName: 'email', operator: 'EQ', value: contactEmail }],
            }],
            properties: ['email', 'firstname', 'lastname', 'company'],
            limit: 1,
          }),
        })
        const searchData = await searchRes.json()
        if (searchData.results?.length > 0) {
          contactId = searchData.results[0].id
        }
      } catch (_) { /* contact search optional */ }
    }

    // 2. Create contact if not found and email provided
    if (!contactId && contactEmail) {
      try {
        const [firstName, ...rest] = (contactName ?? '').split(' ')
        const createRes = await fetch(`${baseUrl}/crm/v3/objects/contacts`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            properties: {
              email: contactEmail,
              firstname: firstName ?? '',
              lastname: rest.join(' ') ?? '',
              company: company ?? '',
              lead_status: 'NEW',
            },
          }),
        })
        const createData = await createRes.json()
        contactId = createData.id ?? null
      } catch (_) { /* contact creation optional */ }
    }

    // 3. Build note content
    const noteLines: string[] = [
      `APEX COMMAND SESSION LOG`,
      `────────────────────────`,
      `Role: ${roleId?.toUpperCase() ?? 'Unknown'}`,
      `Task: ${taskType ?? 'General'}`,
      `Session: ${sessionLabel ?? 'Unnamed'}`,
      `Date: ${new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })} CT`,
      ``,
      `SUMMARY`,
      `────────────────────────`,
      summary ?? 'No summary provided.',
      ``,
      `CONVERSATION EXCERPT`,
      `────────────────────────`,
      ...(messages ?? []).slice(0, 6).map((m: { role: string; content: string }) =>
        `[${m.role.toUpperCase()}]: ${m.content.slice(0, 400)}${m.content.length > 400 ? '...' : ''}`
      ),
      ``,
      `Logged by MAXIMUS · TaikaTranslations BD Stack`,
    ]

    const noteBody = noteLines.join('\n')

    // 4. Create engagement note
    const noteRes = await fetch(`${baseUrl}/crm/v3/objects/notes`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        properties: {
          hs_note_body: noteBody,
          hs_timestamp: Date.now().toString(),
        },
        associations: contactId
          ? [{
              to: { id: contactId },
              types: [{ associationCategory: 'HUBSPOT_DEFINED', associationTypeId: 202 }],
            }]
          : [],
      }),
    })

    if (!noteRes.ok) {
      const err = await noteRes.text()
      throw new Error(`HubSpot note creation failed: ${err}`)
    }

    const noteData = await noteRes.json()

    return Response.json({
      success: true,
      noteId: noteData.id,
      contactId,
      message: contactId
        ? `Session logged to HubSpot. Note ID: ${noteData.id}. Linked to contact ${contactEmail}.`
        : `Session logged to HubSpot as standalone note. Note ID: ${noteData.id}.`,
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return Response.json({ error: message }, { status: 500 })
  }
}
