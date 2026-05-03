from pydantic import BaseModel, Field, model_validator


class Card(BaseModel):
    id: str
    title: str
    details: str


class Column(BaseModel):
    id: str
    title: str
    cardIds: list[str]


class BoardData(BaseModel):
    columns: list[Column]
    cards: dict[str, Card]

    @model_validator(mode="after")
    def validate_board(self) -> "BoardData":
        column_ids = [column.id for column in self.columns]
        if len(column_ids) != len(set(column_ids)):
            raise ValueError("Column ids must be unique")

        seen_card_ids: list[str] = []
        for card_id, card in self.cards.items():
            if card.id != card_id:
                raise ValueError("Card ids must match their map keys")
            if not card.title.strip():
                raise ValueError("Card title is required")

        for column in self.columns:
            if not column.title.strip():
                raise ValueError("Column title is required")
            seen_card_ids.extend(column.cardIds)

        if len(seen_card_ids) != len(set(seen_card_ids)):
            raise ValueError("Card ids cannot appear in more than one column")

        referenced_card_ids = set(seen_card_ids)
        stored_card_ids = set(self.cards.keys())
        if referenced_card_ids != stored_card_ids:
            raise ValueError("Column card ids must match stored cards")

        return self


class BoardCreateRequest(BaseModel):
    title: str = Field(default="Project Board", min_length=1)


class BoardSummary(BaseModel):
    id: int
    title: str
    card_count: int = Field(alias="cardCount")


class BoardRecord(BoardData):
    id: int
    title: str


DEFAULT_BOARD = BoardData(
    columns=[
        Column(id="col-backlog", title="Backlog", cardIds=["card-1", "card-2"]),
        Column(id="col-discovery", title="Discovery", cardIds=["card-3"]),
        Column(id="col-progress", title="In Progress", cardIds=["card-4", "card-5"]),
        Column(id="col-review", title="Review", cardIds=["card-6"]),
        Column(id="col-done", title="Done", cardIds=["card-7", "card-8"]),
    ],
    cards={
        "card-1": Card(
            id="card-1",
            title="Align roadmap themes",
            details="Draft quarterly themes with impact statements and metrics.",
        ),
        "card-2": Card(
            id="card-2",
            title="Gather customer signals",
            details="Review support tags, sales notes, and churn feedback.",
        ),
        "card-3": Card(
            id="card-3",
            title="Prototype analytics view",
            details="Sketch initial dashboard layout and key drill-downs.",
        ),
        "card-4": Card(
            id="card-4",
            title="Refine status language",
            details="Standardize column labels and tone across the board.",
        ),
        "card-5": Card(
            id="card-5",
            title="Design card layout",
            details="Add hierarchy and spacing for scanning dense lists.",
        ),
        "card-6": Card(
            id="card-6",
            title="QA micro-interactions",
            details="Verify hover, focus, and loading states.",
        ),
        "card-7": Card(
            id="card-7",
            title="Ship marketing page",
            details="Final copy approved and asset pack delivered.",
        ),
        "card-8": Card(
            id="card-8",
            title="Close onboarding sprint",
            details="Document release notes and share internally.",
        ),
    },
)
