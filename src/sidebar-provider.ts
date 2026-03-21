import * as vscode from "vscode";
import * as fs from "fs";
import * as path from "path";

export class CanvasSidebarProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = "canvasView";

  constructor(
    private readonly _extensionUri: vscode.Uri,
    private readonly _context: vscode.ExtensionContext,
  ) {}

  resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    token: vscode.CancellationToken,
  ): Thenable<void> | void {
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri],
    };

    webviewView.webview.html = this._getHTML(webviewView.webview);

    webviewView.webview.onDidReceiveMessage(async (message) => {
      this.handleMessage(webviewView, message);
    });
  }

  private async handleMessage(webviewView: vscode.WebviewView, message: any) {
    switch (message.command) {
      case "getToken":
        const tokenExists =
          (await this._context.secrets.get("canvasApiToken")) !== undefined;
        webviewView.webview.postMessage({
          command: "checkToken",
          tokenExists: tokenExists,
        });
        break;
      case "saveToken":
        await this._context.secrets.store("canvasApiToken", message.token);
        webviewView.webview.postMessage({
          command: "tokenSaved",
        });
        break;
      case "resetToken":
        await this._context.secrets.delete("canvasApiToken");
        webviewView.webview.postMessage({
          command: "tokenReset",
        });
        break;
      case "loadCourses":
        try {
          const courses = await this._loadCourses();
          webviewView.webview.postMessage({
            command: "courses",
            courses: courses,
          });
        } catch (error: any) {
          webviewView.webview.postMessage({
            command: "coursesFail",
            message: error.message,
          });
        }
        break;
      case "loadAssignments":
        console.log("ajsoifjdsa;lkfj");
        try {
          const assignments = await this._loadAssignments(message.course);
          webviewView.webview.postMessage({
            command: "assignments",
            assignments: assignments,
          });
        } catch (error: any) {
          webviewView.webview.postMessage({
            command: "assignmentsFail",
            message: error.message,
          });
        }
        break;
    }
  }

  private async _loadCourses(): Promise<any> {
    const token = await this._context.secrets.get("canvasApiToken");
    const canvasUrl = "https://mcpsmd.instructure.com";

    const response = await fetch(
      `${canvasUrl}/api/v1/users/self/favorites/courses?per_page=100`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      },
    );

    if (!response.ok) {
      throw new Error(`Canvas API error: ${response.statusText}`);
    }

    return await response.json();
  }

  private async _loadAssignments(courseId: any): Promise<any> {
    const token = await this._context.secrets.get("canvasApiToken");
    const canvasUrl = "https://mcpsmd.instructure.com";

    const response = await fetch(
      `${canvasUrl}/api/v1/courses/${courseId}/assignments?per_page=100&order_by=due_at`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      },
    );

    if (!response.ok) {
      throw new Error(`Canvas API error: ${response.statusText}`);
    }

    return await response.json();
  }

  private _getHTML(webview: vscode.Webview): string {
    const htmlPath = path.join(
      this._extensionUri.fsPath,
      "media",
      "sidebar.html",
    );

    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, "media", "sidebar.js"),
    );

    let html = fs.readFileSync(htmlPath, "utf-8");
    html = html.replace("{{scriptUri}}", scriptUri.toString());

    return html;
  }
}
