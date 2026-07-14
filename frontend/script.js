async function askAI() {

    const subject = document.getElementById("subject").value;
    const question = document.getElementById("question").value;
    const answerDiv = document.getElementById("answer");

    if (question.trim() === "") {
        alert("Please enter a question.");
        return;
    }

    answerDiv.innerHTML = "Thinking...";

    const finalQuestion =
        "Subject: " + subject + "\n\nQuestion: " + question;

    try {

        const response = await fetch(
            `http://127.0.0.1:8000/ask?question=${encodeURIComponent(finalQuestion)}`
        );

        const data = await response.json();

        answerDiv.innerHTML = marked.parse(data.answer);

        // Save last chat
        localStorage.setItem("lastQuestion", question);
        localStorage.setItem("lastAnswer", data.answer);

    } catch (error) {

        answerDiv.innerHTML = "Error connecting to backend.";

    }

}

window.onload = function () {

    const lastQuestion = localStorage.getItem("lastQuestion");
    const lastAnswer = localStorage.getItem("lastAnswer");

    if (lastQuestion && lastAnswer) {

        document.getElementById("question").value = lastQuestion;
        document.getElementById("answer").innerHTML = marked.parse(lastAnswer);

    }

}

function clearChat() {

    localStorage.clear();

    document.getElementById("question").value = "";
    document.getElementById("answer").innerHTML = "";

}