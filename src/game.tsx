import { useState } from "react";
import {
  Card,
  CardRank,
  CardDeck,
  CardSuit,
  GameState,
  Hand,
  GameResult,
} from "./types";

//UI Elements
const CardBackImage = () => (
  <img
    alt="Hidden Card"
    className="card-img"
    src={process.env.PUBLIC_URL + `/SVG-cards/png/1x/back.png`}
  />
);

const CardImage = ({ suit, rank }: Card) => {
  const card = rank === CardRank.Ace ? 1 : rank;
  return (
    <img
      alt={`${rank} of ${suit}`}
      className="card-img"
      src={
        process.env.PUBLIC_URL +
        `/SVG-cards/png/1x/${suit.slice(0, -1)}_${card}.png`
      }
    />
  );
};

//Setup
const newCardDeck = (): CardDeck =>
  Object.values(CardSuit)
    .map((suit) =>
      Object.values(CardRank).map((rank) => ({
        suit,
        rank,
      }))
    )
    .reduce((a, v) => [...a, ...v]);

const shuffle = (deck: CardDeck): CardDeck => {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const takeCard = (deck: CardDeck): { card: Card; remaining: CardDeck } => {
  const card = deck[deck.length - 1];
  const remaining = deck.slice(0, deck.length - 1);
  return { card, remaining };
};

const setupGame = (): GameState => {
  const cardDeck = shuffle(newCardDeck());
  const initialState: GameState = {
    playerHand: cardDeck.slice(cardDeck.length - 2, cardDeck.length),
    dealerHand: cardDeck.slice(cardDeck.length - 4, cardDeck.length - 2),
    cardDeck: cardDeck.slice(0, cardDeck.length - 4),
    turn: "player_turn",
  };

  // If player starts with Blackjack, dealer must play immediately
  // const playerScore = calculateHandScore(initialState.playerHand);
  // if (playerScore === 21) {
  //   return playerStands(initialState);
  // }

  return initialState;
};

//Scoring
const getCardValue = (rank: CardRank): number => {
  if (
    rank === CardRank.Jack ||
    rank === CardRank.Queen ||
    rank === CardRank.King
  ) {
    return 10;
  }
  if (rank === CardRank.Ace) {
    return 11;
  }
  return parseInt(rank, 10);
};

const calculateHandScore = (hand: Hand): number => {
  let score = hand.reduce((acc, card) => acc + getCardValue(card.rank), 0);
  let aces = hand.filter((card) => card.rank === CardRank.Ace).length;

  while (score > 21 && aces > 0) {
    score -= 10;
    aces -= 1;
  }
  return score;
};

const getScoreDisplay = (hand: Hand): string => {
  const score = calculateHandScore(hand);
  const hardScore = hand.reduce((acc, card) => {
    const val = getCardValue(card.rank);
    return acc + (card.rank === CardRank.Ace ? 1 : val);
  }, 0);

  if (score > hardScore && score <= 21) {
    return `${score} / ${hardScore}`;
  }
  return score.toString();
};

const determineGameResult = (state: GameState): GameResult => {
  const playerScore = calculateHandScore(state.playerHand);
  const dealerScore = calculateHandScore(state.dealerHand);

  const isBlackjack = (hand: Hand) =>
    hand.length === 2 && calculateHandScore(hand) === 21;

  const playerBJ = isBlackjack(state.playerHand);
  const dealerBJ = isBlackjack(state.dealerHand);

  if (playerScore > 21) return "dealer_win";
  if (dealerScore > 21) return "player_win";

  if (playerBJ && !dealerBJ) return "player_win";
  if (dealerBJ && !playerBJ) return "dealer_win";
  if (playerBJ && dealerBJ) return "draw";

  if (playerScore > dealerScore) return "player_win";
  if (dealerScore > playerScore) return "dealer_win";

  return "draw";
};

//Player Actions
const playerStands = (state: GameState): GameState => {
  let currentDeck = [...state.cardDeck];
  let currentDealerHand = [...state.dealerHand];

  while (calculateHandScore(currentDealerHand) < 17 && currentDeck.length > 0) {
    const { card, remaining } = takeCard(currentDeck);
    currentDealerHand.push(card);
    currentDeck = remaining;
  }

  return {
    ...state,
    cardDeck: currentDeck,
    dealerHand: currentDealerHand,
    turn: "dealer_turn",
  };
};

const playerHits = (state: GameState): GameState => {
  const { card, remaining } = takeCard(state.cardDeck);
  const newPlayerHand = [...state.playerHand, card];
  const newScore = calculateHandScore(newPlayerHand);

  return {
    ...state,
    cardDeck: remaining,
    playerHand: newPlayerHand,
    // Turn transitions to dealer immediately on bust
    turn: newScore > 21 ? "dealer_turn" : "player_turn",
  };
};

//UI Component
const Game = (): JSX.Element => {
  const [state, setState] = useState(setupGame());

  const rawResult = determineGameResult(state);
  const playerScore = calculateHandScore(state.playerHand);
  const isPlayerBJ = state.playerHand.length === 2 && playerScore === 21;
  // Non-BJ 21s must wait for dealer to play. Turn transitions to dealer_turn when player is done.
  const isGameOver = state.turn === "dealer_turn" || isPlayerBJ;
  const result = isGameOver ? rawResult : "no_result";
  const showResult = result !== "no_result";

  return (
    <div className="game-container">
      <div className="mb-4">
        <h1 className="text-3xl font-black italic tracking-tighter">ANTIGRAVITY BLACKJACK</h1>
        <p className="text-xs opacity-50 uppercase tracking-widest mt-1">Deck: {state.cardDeck.length} cards</p>
      </div>

      {/* Dealer Hand Section */}
      <div className="dealer-hand-container">
        <h2 className="hand-title">Dealer</h2>
        <div className="cards-display">
          {state.turn === "player_turn" && !isGameOver ? (
            <>
              <CardBackImage />
              <CardImage {...state.dealerHand[1]} />
            </>
          ) : (
            state.dealerHand.map((card, i) => <CardImage key={i} {...card} />)
          )}
        </div>
        <div className="score-badge mt-2">
          Score: {state.turn === "player_turn" && !isGameOver
            ? getScoreDisplay([state.dealerHand[1]])
            : getScoreDisplay(state.dealerHand)}
        </div>
      </div>

      {showResult && (
        <div className="result-banner">
          {result === "draw" ? "PUSH" : result.replace("_", " ")}
        </div>
      )}

      {/* Player Hand Section */}
      <div className="player-hand-container mt-4">
        <div className="score-badge mb-2">
          Score: {getScoreDisplay(state.playerHand)}
        </div>
        <div className="cards-display">
          {state.playerHand.map((card, i) => <CardImage key={i} {...card} />)}
        </div>
        <h2 className="hand-title">Player</h2>
      </div>

      {/* Controls Footer */}
      <div className="controls-footer">
        <button
          className="game-button btn-hit"
          disabled={state.turn === "dealer_turn" || isGameOver}
          onClick={(): void => setState(playerHits)}
          title="Hit"
        >
          HIT
        </button>
        <button
          className="game-button btn-stand"
          disabled={state.turn === "dealer_turn" || isGameOver}
          onClick={(): void => setState(playerStands)}
          title="Stand"
        >
          STAY
        </button>
        <button
          className="game-button btn-reset"
          onClick={(): void => setState(setupGame())}
          title="New Game"
        >
          NEW
        </button>
      </div>
    </div>
  );
};

export {
  Game,
  playerHits,
  playerStands,
  determineGameResult,
  calculateHandScore,
  setupGame,
};
