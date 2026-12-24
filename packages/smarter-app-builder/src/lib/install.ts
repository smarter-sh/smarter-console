/**
 * The commands that install the smarter command on the person's computer, and git with it, by operating system: the
 * same Homebrew and Chocolatey packages as in smarter-cli's README and in the email that brings a student their API key.
 */

export type System = "macos" | "windows";

export interface InstallCommands {
  /** The program that installs other programs: its name, and the commands that look for it and install it. */
  manager: string;
  checkManager: string;
  installManager: string;
  install: string;
  update: string;
  uninstall: string;
}

export const INSTALL_COMMANDS: Record<System, InstallCommands> = {
  macos: {
    manager: "Homebrew",
    checkManager: "brew --version",
    installManager: '/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"',
    install:
      "brew tap smarter-sh/tap https://github.com/smarter-sh/homebrew-tap && brew trust smarter-sh/tap && brew install smarter",
    update: "brew update && brew upgrade smarter",
    uninstall: "brew uninstall smarter",
  },
  windows: {
    manager: "Chocolatey",
    checkManager: "choco --version",
    installManager:
      "Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))",
    install: "choco install git smarter -y",
    update: "choco upgrade smarter -y",
    uninstall: "choco uninstall smarter -y",
  },
};

/** Lists the commands of the smarter command, which shows that it is installed. */
export const HELP_COMMAND = "smarter --help";

/** Where the api's configure command has the API key: the backend's API_KEY_PLACEHOLDER. */
export const API_KEY_PLACEHOLDER = "YOUR_API_KEY";

/** The operating system that the browser runs on. Any other than Windows gets the instructions for macOS. */
export function currentSystem(): System {
  return navigator.userAgent.includes("Windows") ? "windows" : "macos";
}
