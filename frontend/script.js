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

    // The server has a 20-second Gemini timeout; this is a final browser-side safeguard.
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    try {
        const response = await fetch(
            `/ask?question=${encodeURIComponent(finalQuestion)}`,
            { signal: controller.signal }
        );
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || `Request failed (HTTP ${response.status}).`);
        }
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
            ? "This request timed out. Please try again. If it keeps happening, check the Render logs."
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
