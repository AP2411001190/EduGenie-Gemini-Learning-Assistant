const questionInput = document.getElementById("question");
const subjectInput = document.getElementById("subject");
const answerElement = document.getElementById("answer");
const statusElement = document.getElementById("status");
const askButton = document.getElementById("ask-button");

function renderAnswer(markdown) {
    const html = window.marked
        ? window.marked.parse(markdown)
        : String(markdown).replace(/[&<>"]/g, (character) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
        })[character]);
    answerElement.innerHTML = window.DOMPurify
        ? window.DOMPurify.sanitize(html)
        : html;
}

async function readApiResponse(response) {
    const contentType = response.headers.get("content-type") || "";
    const body = await response.text();

    if (!contentType.toLowerCase().includes("application/json")) {
        if (response.status === 502 || response.status === 503 || response.status === 504) {
            throw new Error("EduGenie's server is temporarily unavailable or waking up. Wait 30 seconds and try again. If this continues, check Render Logs.");
        }
        throw new Error(`The server returned an unexpected response (HTTP ${response.status}), not JSON. Check Render Logs.`);
    }

    let data;
    try {
        data = JSON.parse(body);
    } catch {
        throw new Error("EduGenie received an unreadable response from the server. Please try again.");
    }

    if (!response.ok) {
        throw new Error(data.detail || `Request failed (HTTP ${response.status}).`);
    }
    return data;
}

async function askAI() {
    const question = questionInput.value.trim();
    if (!question) {
        statusElement.textContent = "Please enter a question first.";
        questionInput.focus();
        return;
    }

    const finalQuestion = `Subject: ${subjectInput.value}\n\nQuestion: ${question}`;
    askButton.disabled = true;
    askButton.textContent = "Thinking…";
    statusElement.textContent = "EduGenie is preparing your answer…";
    answerElement.textContent = "Thinking through your question…";

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    try {
        const response = await fetch(
            `/ask?question=${encodeURIComponent(finalQuestion)}`,
            { signal: controller.signal }
        );
        const data = await readApiResponse(response);

        if (typeof data.answer !== "string" || !data.answer.trim()) {
            throw new Error("EduGenie returned an empty answer. Please try again.");
        }

        renderAnswer(data.answer);
        statusElement.textContent = `Answered with ${data.model || "Gemini"}`;
        localStorage.setItem("edugenie:lastQuestion", question);
        localStorage.setItem("edugenie:lastAnswer", data.answer);
        localStorage.setItem("edugenie:lastSubject", subjectInput.value);
    } catch (error) {
        const message = error.name === "AbortError"
            ? "This request timed out after 30 seconds. Please try again; if it repeats, check Render Logs."
            : (error.message || "Unable to connect. Please try again.");
        answerElement.textContent = message;
        statusElement.textContent = "Request failed";
    } finally {
        clearTimeout(timeoutId);
        askButton.disabled = false;
        askButton.innerHTML = 'Ask EduGenie <span aria-hidden="true">→</span>';
    }
}

function clearChat() {
    questionInput.value = "";
    answerElement.innerHTML = '<p class="empty-state">Your explanation will appear here. Start by asking a question above.</p>';
    statusElement.textContent = "Ready when you are";
    localStorage.removeItem("edugenie:lastQuestion");
    localStorage.removeItem("edugenie:lastAnswer");
    localStorage.removeItem("edugenie:lastSubject");
    questionInput.focus();
}

document.getElementById("ask-button").addEventListener("click", askAI);
document.getElementById("clear-button").addEventListener("click", clearChat);
questionInput.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") askAI();
});

const savedQuestion = localStorage.getItem("edugenie:lastQuestion");
const savedAnswer = localStorage.getItem("edugenie:lastAnswer");
const savedSubject = localStorage.getItem("edugenie:lastSubject");
if (savedQuestion && savedAnswer) {
    questionInput.value = savedQuestion;
    if (savedSubject) subjectInput.value = savedSubject;
    renderAnswer(savedAnswer);
    statusElement.textContent = "Restored your previous answer";
}
