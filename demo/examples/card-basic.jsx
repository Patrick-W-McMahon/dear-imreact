import { Card, CardGrid } from "dear-imreact";
const cards = [
  {
    id: "plan",
    title: "Project brief",
    description: "Goals, milestones, and scope.",
  },
  {
    id: "sketch",
    title: "Sketchbook",
    description: "Early ideas and rough layouts.",
  },
  {
    id: "notes",
    title: "Studio notes",
    description: "Decisions and next steps.",
  },
];
export default function Example() {
  return (
    <CardGrid>
      {cards.map((card) => (
        <Card key={card.id} heading={card.title}>
          {card.description}
        </Card>
      ))}
    </CardGrid>
  );
}
