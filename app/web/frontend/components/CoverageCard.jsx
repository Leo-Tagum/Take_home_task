import { useNavigate } from "react-router-dom";
import { Badge, Box, Button, Card, HorizontalStack, Text, VerticalStack } from "@shopify/polaris";
import { CoverageBreakdown } from "./CoverageBreakdown";
import { CoverageRing } from "./CoverageRing";
import { formatBudgetRange, formatMoney } from "../utils/format";
import { scoreLabel, scoreTone, toneToBadgeStatus } from "../utils/coverage";

/**
 * One persona coverage card (task8.md 8.2): icon + name, Coverage Score as
 * a ring + tone Badge, the breadth/budget/freshness breakdown, product
 * count, budget-fit line, and an "Edit persona" link into Task 9's editor.
 *
 * Navigates with react-router's `navigate` rather than Polaris `Link` —
 * the template's `AppBridgeLink` (components/providers/PolarisProvider.jsx)
 * opens internal `url`s via `window.open`, which would break out of the
 * embedded SPA instead of doing a client-side route change.
 */
export function CoverageCard({ persona, index = 0 }) {
  const navigate = useNavigate();
  const tone = scoreTone(persona.score);
  const { priceRange } = persona;

  const budgetLine = priceRange
    ? `Covers ${formatMoney(priceRange.min)}–${formatMoney(priceRange.max)} of a ${formatBudgetRange(persona.budgetMin, persona.budgetMax)} target`
    : `No products assigned yet — nothing covers the ${formatBudgetRange(persona.budgetMin, persona.budgetMax)} target`;

  return (
    <div className="cs-coverage-card" style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}>
      <Card>
        <Box padding="4">
          <VerticalStack gap="4">
            <HorizontalStack align="space-between" blockAlign="start" gap="2" wrap={false}>
              <HorizontalStack gap="3" blockAlign="center" wrap={false}>
                <span className="cs-coverage-card__icon" aria-hidden="true">
                  {persona.icon}
                </span>
                <VerticalStack gap="0">
                  <Text as="h3" variant="headingMd">
                    {persona.name}
                  </Text>
                  <Text as="span" variant="bodySm" color="subdued">
                    {persona.productCount} product{persona.productCount === 1 ? "" : "s"} assigned
                  </Text>
                </VerticalStack>
              </HorizontalStack>
              <CoverageRing score={persona.score} />
            </HorizontalStack>

            <Text as="span" visuallyHidden>
              Coverage score: {persona.score} out of 100, {scoreLabel(persona.score)}
            </Text>

            <HorizontalStack align="space-between" blockAlign="center">
              <Badge status={toneToBadgeStatus(tone)}>{scoreLabel(persona.score)}</Badge>
              {!persona.active && <Badge>Inactive</Badge>}
            </HorizontalStack>

            <CoverageBreakdown breakdown={persona.breakdown} />

            <Text as="p" variant="bodySm" color="subdued">
              {budgetLine}
            </Text>

            <div className="cs-coverage-card__footer">
              <Button plain onClick={() => navigate(`/personas/${persona.id}`)}>
                Edit persona
              </Button>
            </div>
          </VerticalStack>
        </Box>
      </Card>
    </div>
  );
}
