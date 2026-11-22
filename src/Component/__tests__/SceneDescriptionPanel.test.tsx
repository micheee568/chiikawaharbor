/**
 * Tests for the scene description panel (`../SceneDescriptionPanel.tsx`), which `SceneApp.tsx` draws above the render
 * window from a scene's `Description`.
 */
import React from "react";
import {render, screen} from "@testing-library/react";
import {SceneDescriptionPanel} from "../SceneDescriptionPanel";

describe("SceneDescriptionPanel", () => {
    test("shows the title, summary, features and controls", () => {
        render(<SceneDescriptionPanel description={{
            title: "My Scene",
            summary: "A short summary.",
            features: ["Feature one", "Feature two"],
            controls: ["Press X"],
        }}/>);
        expect(screen.getByRole("heading", {name: "My Scene"})).toBeTruthy();
        expect(screen.getByText("A short summary.")).toBeTruthy();
        expect(screen.getByText("Demonstrates")).toBeTruthy();
        expect(screen.getAllByRole("listitem").map(li => li.textContent)).toEqual(["Feature one", "Feature two", "Press X"]);
    });

    test("backticks become inline code", () => {
        const {container} = render(<SceneDescriptionPanel description={{summary: "Call `addNode` then `timeUpdate`."}}/>);
        const codes = Array.from(container.querySelectorAll("code")).map(c => c.textContent);
        expect(codes).toEqual(["addNode", "timeUpdate"]);
        expect(container.querySelector("p")!.textContent).toBe("Call addNode then timeUpdate.");
    });

    test("leaves out a missing title and empty lists", () => {
        const {container} = render(<SceneDescriptionPanel description={{summary: "Only a summary.", features: []}}/>);
        expect(container.querySelector("h2")).toBeNull();
        expect(container.querySelector("ul")).toBeNull();
        expect(screen.queryByText("Demonstrates")).toBeNull();
    });

    test("shows detail sections, in order, between the summary and the lists", () => {
        const {container} = render(<SceneDescriptionPanel description={{
            summary: "Summary.",
            details: [
                {heading: "How it works", paragraphs: ["First `step`.", "Second step."]},
                {heading: "Best settings", paragraphs: ["Turn it on."]},
            ],
            features: ["A feature"],
        }}/>);
        const headings = Array.from(container.querySelectorAll("h3")).map(h => h.textContent);
        expect(headings).toEqual(["How it works", "Best settings", "Demonstrates"]);
        const paragraphs = Array.from(container.querySelectorAll("p")).map(p => p.textContent);
        expect(paragraphs).toEqual(["Summary.", "First step.", "Second step.", "Turn it on."]);
        expect(container.querySelector(".scene-description-section code")!.textContent).toBe("step");
    });
});
