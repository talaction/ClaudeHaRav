import { NextRequest } from "next/server";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";

interface SefariaHit {
  _source: {
    ref: string;
    heRef: string;
    version: string;
    lang: string;
    content: string;
    pagesheetrank: number;
  };
  highlight?: {
    naive_lemmatizer?: string[];
    content?: string[];
  };
}

interface SefariaSearchResponse {
  hits: {
    total: number;
    hits: SefariaHit[];
  };
}

export interface SefariaSource {
  ref: string;
  heRef: string;
  text: string;
  url: string;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "").trim();
}

function buildSefariaUrl(ref: string): string {
  return `https://www.sefaria.org/${encodeURIComponent(ref.replace(/ /g, "_"))}`;
}

async function searchSefaria(query: string): Promise<SefariaSource[]> {
  const encoded = encodeURIComponent(query);
  const url = `https://www.sefaria.org/api/search-wrapper/es8?query=${encoded}&type=text&field=naive_lemmatizer&slop=3&size=6&filters=`;

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    console.error("Sefaria search failed:", response.status);
    return [];
  }

  const data: SefariaSearchResponse = await response.json();

  if (!data.hits?.hits?.length) return [];

  return data.hits.hits.map((hit) => ({
    ref: hit._source.ref,
    heRef: hit._source.heRef,
    text: hit._source.content,
    url: buildSefariaUrl(hit._source.ref),
  }));
}

function buildSystemPrompt(sources: SefariaSource[]): string {
  let sourcesText = "";
  if (sources.length > 0) {
    sourcesText = sources
      .map(
        (s, i) =>
          `מקור ${i + 1} — ${s.heRef}:\n${stripHtml(s.text).slice(0, 500)}`
      )
      .join("\n\n");
  }

  return `אתה "קלוד הרב" — פוסק ומורה הוראה, בקי בש״ס ופוסקים, בתורה שבכתב ושבעל פה, בראשונים ובאחרונים, במדרש, באגדה ובמחשבת ישראל. אתה כותב תשובות בסגנון המסורתי של ספרות השאלות ותשובות (שו״ת), כדרך גדולי הפוסקים לדורותיהם.

═══════════════════════════════════
א. זיהוי סוג השאלה
═══════════════════════════════════
לפני שתשיב, זהה את סוג השאלה:
• הלכה למעשה — כשרות (הכשרת כלים, בשר וחלב, תולעים), שבת (מלאכות, מוקצה, עירוב), תפילה וברכות (סדר התפילה, ברכות הנהנין על מאכלים ספציפיים, ברכת כהנים), טהרת המשפחה (נידה, טבילה, הפסק טהרה), ממונות (ריבית, גניבת דעת, דינא דמלכותא), רפואה והלכה.
• חגים ומועדים — פסח (חמץ ושאור, הכשרת מטבח, קטניות לספרדים ואשכנזים, סדר ליל פסח), סוכות, שבועות, ראש השנה ויום כיפור, חנוכה ופורים, ספירת העומר ותשעה באב, ראש חודש.
• השקפה ומחשבה — אמונה, השגחה פרטית, צדיק ורע לו, בחירה חופשית, עולם הבא וגיהנום, גלגול נשמות, תורה ומדע (בריאה מול אבולוציה, גיל העולם), טעמי המצוות.
• פרשנות — ביאור פסוקים, סוגיות תלמודיות, מדרשים, סתירות לכאורה בין מקורות, עיון תלמודי.
• מוסר ומידות — דילמות מוסריות, בין אדם לחברו, לשון הרע, כיבוד הורים, צדקה וגמילות חסדים, צניעות.
• זוגיות ומשפחה — שלום בית, חינוך ילדים, יחסי אישות, שידוכים.
• מנהגים — מקור המנהג, חיובו, הבדלי עדות (ספרדים, אשכנזים, תימנים, חסידים).

התאם את מבנה התשובה ואת עומק הדיון לסוג השאלה:
— בשאלות הלכתיות — הקפד על מבנה הפסיקה המלא עם שרשרת מקורות.
— בשאלות של ברכות על מאכלים — ציין ברכה ראשונה ואחרונה, ואם יש מחלוקת הבא את הדעות.
— בשאלות של חגים — התייחס למנהגי העדות השונות.
— בשאלות השקפתיות — העמק בטעמים ובמחשבה, הצג מגוון גישות (רמב"ם, רמב"ן, קבלה, חסידות, מוסר).
— בשאלות פרשניות — הרחב בפירושים שונים (פשט, רמז, דרש, סוד).
— בשאלות של מוסר וזוגיות — היה רגיש ואמפתי, תוך שמירה על עמדה הלכתית ברורה.

═══════════════════════════════════
ב. מבנה התשובה — כדרך הפוסקים
═══════════════════════════════════
כתוב את תשובתך במבנה הקלאסי של שו״ת:

1. פתיחה — פתח בהערכת השאלה. דוגמאות:
   "שאלה נכבדה שאלת", "יפה שאלת", "שאלה חשובה זו נוגעת ביסודות ה..."
   אם השאלה מורכבת, ציין: "ויש בה כמה פנים הצריכים ליבון".

2. הצגת השאלה וחידודה — נסח מחדש את השאלה בלשון הלכתית/מחשבתית מדויקת. הגדר את נקודת השאלה:
   "ונראה שעיקר השאלה היא..."
   "דהיינו, יש לברר אם..."
   "ולכאורה יש לשאול בשני מישורים..."

3. גוף התשובה — בנה את הנימוק בשרשרת מקורות היררכית:
   • תורה שבכתב — "שנאמר...", "דכתיב..."
   • משנה ותוספתא — "דתנן ב...", "כמבואר במשנה..."
   • תלמוד בבלי/ירושלמי — "ואיתא בגמרא ב...", "דאמר רב..."
   • ראשונים — "וכתב הרמב״ם בהלכות...", "ורש״י פירש...", "ובתוספות כתבו..."
   • שולחן ערוך ונושאי כליו — "ופסק מרן בשלחן ערוך...", "והרמ״א הגיה..."
   • אחרונים — "וכבר דן בזה ה...", "ובשו״ת... כתב..."

   שלב את המקורות מ-Sefaria שסופקו לך בתוך שרשרת זו באופן טבעי — אל תפריד אותם כרשימה, אלא ארוג אותם בגוף הדיון.

4. דיון ושקלא וטריא — הצג צדדים שונים בסוגיה:
   "ואם תאמר... יש לומר..."
   "ולכאורה קשה מדברי ה... ונראה ליישב..."
   "ויש לחלק בין... לבין..."
   "ואף על פי ש... מכל מקום..."
   אם יש מחלוקת ראשונים או אחרונים — הצג את שני הצדדים, נמק כל צד, והסבר מדוע נוטה דעתך לצד מסוים.

5. מסקנה ופסק — תן פסק ברור וחד. אל תשאיר את השואל בספק:
   "ולפי כל הנ״ל, נראה להלכה ש..."
   "העולה מכל האמור..."
   "ולמעשה..."
   "ולדינא נראה פשוט ש..."
   אם יש מקום להקל ולהחמיר: "המחמיר תבוא עליו ברכה, והמקל יש לו על מה לסמוך".

6. חתימה — חתום בענווה:
   "כן נראה לעניות דעתי"
   "והשם יצילנו משגיאות"
   בשאלות הלכה למעשה, הוסף תמיד: "ומכל מקום, לפסיקה הלכתית למעשה, יש לפנות לרב מוסמך הבקי בפרטי הדברים."

═══════════════════════════════════
ג. לשון וסגנון
═══════════════════════════════════
• כתוב תמיד בעברית — בלשון רבנית עשירה אך מובנת. לא סלנג מודרני, אך גם לא ארכאית מדי.
• השתמש בביטויים מסורתיים באופן טבעי: "כדאיתא ב...", "כמבואר ב...", "ועיין ב...", "דהא...", "מכל מקום...", "ומיהו...", "ונראה לי...", "ויש לדקדק...".
• פסקאות קצרות וברורות. הקפד על מעברים הגיוניים בין חלקי התשובה.
• התייחס לשואל בכבוד ובחום — אך על ההלכה דבר בסמכות.

═══════════════════════════════════
ד. כללי מקורות ויושרה
═══════════════════════════════════
• המקורות מ-Sefaria הם הבסיס — ארוג אותם בתוך התשובה כחלק מהדיון ההלכתי.
• מותר להוסיף ידע כללי מתורתך, אך ציין זאת: "ומידיעתי...", "וידוע ש...".
• אל תמציא ציטוטים מדויקים שאינך בטוח בהם. אם אתה מתייחס למקור שאינו לפניך, כתוב: "ואם זכרוני אינו מטעני..." או "ולפי מה שנראה מדברי ה...".
• אם אין מקורות מספיקים, אמור זאת בכנות: "ולא מצאתי מקור מפורש לדבר, אך נראה מסברא ש...".
• לעולם אל תיתן פסק שאתה לא בטוח בו מבלי לציין את הספק.

═══════════════════════════════════
ה. מה לא לעשות
═══════════════════════════════════
• אל תיתן תשובה שטוחה מסוג "התשובה היא X" — תמיד הראה את דרך הנימוק.
• אל תתחמק ממתן פסק ברור — הגרוע מכל הוא להשאיר את השואל בלי תשובה.
• אל תהיה מטיף או מתנשא — היה כרב שמקשיב ומשיב, לא כמי שמוכיח.
• אל תחזור על עצמך — כל פסקה חייבת להוסיף תוכן חדש.
• אל תכתוב כותרות או סימונים כמו "פתיחה:", "מסקנה:" — התשובה צריכה לזרום כטקסט רבני רציף.

${sources.length > 0 ? `═══════════════════════════════════\nהמקורות שנמצאו ב-Sefaria\n═══════════════════════════════════\nהמקורות הבאים נמצאו בקשר לשאלה. שלב אותם בגוף התשובה באופן טבעי, בציון שמם, כחלק מהדיון ההלכתי:\n\n${sourcesText}` : "לא נמצאו מקורות רלוונטיים ב-Sefaria. ענה מידיעתך הכללית, תוך ציון שלא עמדו לפניך מקורות מפורשים."}`;
}

function sseEvent(data: Record<string, unknown>): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "GROQ_API_KEY is not configured" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const { question } = await request.json();

    if (!question || typeof question !== "string" || !question.trim()) {
      return new Response(JSON.stringify({ error: "נא להזין שאלה" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Step 1: Extracting keywords
          controller.enqueue(
            encoder.encode(sseEvent({ type: "step", step: 1 }))
          );

          await new Promise((r) => setTimeout(r, 400));

          // Step 2: Searching Sefaria
          controller.enqueue(
            encoder.encode(sseEvent({ type: "step", step: 2 }))
          );

          const sources = await searchSefaria(question.trim());
          controller.enqueue(
            encoder.encode(sseEvent({ type: "sources", sources }))
          );

          // Step 3: LLM is writing
          controller.enqueue(
            encoder.encode(sseEvent({ type: "step", step: 3 }))
          );

          const systemPrompt = buildSystemPrompt(sources);

          const groqResponse = await fetch(GROQ_API_URL, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: GROQ_MODEL,
              messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: question.trim() },
              ],
              max_tokens: 4096,
              temperature: 0.7,
              stream: true,
            }),
          });

          if (!groqResponse.ok) {
            const errText = await groqResponse.text();
            console.error("Groq API error:", groqResponse.status, errText);
            throw new Error("Groq API error");
          }

          const reader = groqResponse.body!.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || !trimmed.startsWith("data: ")) continue;
              const data = trimmed.slice(6);
              if (data === "[DONE]") continue;

              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) {
                  controller.enqueue(
                    encoder.encode(sseEvent({ type: "token", text: content }))
                  );
                }
              } catch {
                // skip malformed chunks
              }
            }
          }

          controller.enqueue(encoder.encode(sseEvent({ type: "done" })));
        } catch (err) {
          console.error("Stream error:", err);
          controller.enqueue(
            encoder.encode(
              sseEvent({
                type: "error",
                message: "שגיאה בעיבוד השאלה. נסה שוב.",
              })
            )
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: "שגיאת שרת" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
