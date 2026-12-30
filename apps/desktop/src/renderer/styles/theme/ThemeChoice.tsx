import { useState } from "react";
import { savedTheme, saveTheme, themes, type Theme } from "./theme.ts";
import "./theme-choice.css";

const names: Record<Theme, string> = {
  auto: "Auto",
  light: "Light",
  dark: "Dark",
};

export function ThemeChoice() {
  const [chosen, setChosen] = useState(savedTheme);
  return (
    <fieldset className="theme-choice">
      <legend className="visually-hidden">Theme</legend>
      {themes.map((theme) => (
        <label key={theme}>
          <input
            type="radio"
            name="theme"
            className="visually-hidden"
            checked={theme === chosen}
            onChange={() => {
              saveTheme(theme);
              setChosen(theme);
            }}
          />
          <span>{names[theme]}</span>
        </label>
      ))}
    </fieldset>
  );
}
