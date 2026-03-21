vscode.postMessage({ command: "getToken" });

document.getElementById("saveButton").onclick = () => {
  const token = document.getElementById("token").value;
  vscode.postMessage({ command: "saveToken", token: token });
};
document.getElementById("resetButton").onclick = () => {
  vscode.postMessage({ command: "resetToken" });
};
document.getElementById("courseLoadButton").onclick = () => {
  vscode.postMessage({ command: "loadCourses" });
};
document.getElementById("courseSelect").onchange = () => {
  const courseId = document.getElementById("courseSelect").value;
  vscode.postMessage({ command: "loadAssignments", course: courseId });
};

window.addEventListener("message", (event) => {
  switch (event.data.command) {
    case "checkToken":
      if (event.data.tokenExists) {
        document.getElementById("tokenMessage").textContent = "Token exists!";
      } else {
        document.getElementById("tokenMessage").textContent = "No Token!";
      }
      break;
    case "tokenSaved":
      document.getElementById("tokenMessage").textContent = "Saved Token!";
      document.getElementById("token").value = "";
      break;
    case "tokenReset":
      document.getElementById("tokenMessage").textContent = "Reset token!";
      break;
    case "courses":
      document.getElementById("courseSelect").innerHTML = event.data.courses
        .filter((c) => !c.access_restricted_by_date)
        .map((c) => `<option value="${c.id}">${c.name}</option>`)
        .join("");
      document.getElementById("courseSelectMessage").textContent =
        "Loaded Courses!";
      break;
    case "coursesFail":
      document.getElementById("courseSelectMessage").textContent =
        event.data.message;
      break;
    case "assignments":
      document.getElementById("assignmentSelect").innerHTML =
        event.data.assignments
          .filter((a) => a.submission_types.includes("online_upload")) // only uploadable assignments
          .map((a) => {
            const due = a.due_at
              ? new Date(a.due_at).toLocaleDateString()
              : "No due date";
            return `<option value="${a.id}">${a.name} — Due: ${due}</option>`;
          })
          .join("");
      document.getElementById("assignmentMessage").textContent =
        "Loaded assignments!";
      break;

    case "assignmentsFail":
      document.getElementById("assignmentMessage").textContent =
        event.data.message;
      break;
  }
});
