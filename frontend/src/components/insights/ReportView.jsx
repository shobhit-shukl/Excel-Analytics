import { AlertTriangle, CheckCircle2, FileText, Rocket, Target } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * AI Conclusions tab — the structured written report:
 * executive summary, key findings, business insights, risks,
 * opportunities, recommendations, final conclusion.
 */
export default function ReportView({ file, insights }) {
  const c = insights?.conclusion;
  if (!c) {
    return <p className="py-16 text-center text-muted-foreground">No report available for this file.</p>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Card className="animate-fade-in-up">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" /> Executive Summary
          </CardTitle>
          <CardDescription>{file.displayName}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed">{c.executiveSummary}</p>
        </CardContent>
      </Card>

      <Section title="Key Findings" icon={CheckCircle2} items={c.keyFindings} />
      <Section title="Business Insights" icon={Target} items={c.businessInsights} />
      <Section title="Risk Factors" icon={AlertTriangle} items={c.riskFactors} tone="risk" />
      <Section title="Growth Opportunities" icon={Rocket} items={c.growthOpportunities} />
      <Section title="Recommendations" icon={CheckCircle2} items={c.recommendations} />

      <Card>
        <CardHeader>
          <CardTitle>Final Conclusion</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed">{c.finalConclusion}</p>
        </CardContent>
      </Card>
    </div>
  );
}

function Section({ title, icon: Icon, items, tone }) {
  if (!items?.length) return null;
  return (
    <Card className="animate-fade-in-up">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className={`h-4 w-4 ${tone === 'risk' ? 'text-destructive' : 'text-primary'}`} />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {items.map((item, i) => (
            <li key={i} className="flex gap-2.5 text-sm leading-relaxed">
              <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${tone === 'risk' ? 'bg-destructive' : 'bg-primary'}`} />
              {item}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
