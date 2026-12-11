import { useState } from "react";
import { Card, CardGrid, QuickActions } from "dear-imreact";
const cards = [
  {
    id: "palette",
    title: "Color palettes",
    glyph: "◐",
    start: "#10695f",
    end: "#2cb69a",
    detail: "A collection of colors for new projects.",
  },
  {
    id: "type",
    title: "Typography",
    glyph: "Aa",
    start: "#49378b",
    end: "#9a68dc",
    detail: "Display and body text pairings.",
  },
  {
    id: "layout",
    title: "Layout guides",
    glyph: "▦",
    start: "#99473d",
    end: "#ed8c62",
    detail: "Spacing and composition references.",
  },
];
export default function Example() {
  const [saved, setSaved] = useState([]);
  const [detail, setDetail] = useState("");
  return (
    <>
      <CardGrid>
        {cards.map((card) => {
          const favorite = saved.includes(card.id);
          return (
            <QuickActions
              key={card.id}
              presentation="overlay"
              label={"Actions for " + card.title}
              actions={[
                {
                  id: "save",
                  label: "Favorite " + card.title,
                  icon: favorite ? "★" : "☆",
                  pressed: favorite,
                  onAction: () =>
                    setSaved((values) =>
                      values.includes(card.id)
                        ? values.filter((v) => v !== card.id)
                        : [...values, card.id],
                    ),
                },
                {
                  id: "info",
                  label: "About " + card.title,
                  icon: "ⓘ",
                  onAction: () => setDetail(card.detail),
                },
              ]}
            >
              <Card
                heading={card.title}
                media={
                  <div
                    aria-hidden
                    style={{
                      display: "grid",
                      placeItems: "center",
                      minHeight: 90,
                      color: "white",
                      font: "700 34px system-ui",
                      background:
                        "linear-gradient(130deg," +
                        card.start +
                        "," +
                        card.end +
                        ")",
                    }}
                  >
                    {card.glyph}
                  </div>
                }
              >
                {favorite ? "Saved to favorites" : "Project resource"}
              </Card>
            </QuickActions>
          );
        })}
      </CardGrid>
      <p role="status">{detail || "Hover a card, or use its actions button."}</p>
    </>
  );
}
