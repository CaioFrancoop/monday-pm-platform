import { Download, FileSpreadsheet } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const REPORTS = [
  {
    title: "Projetos",
    description: "Todos os projetos visíveis para você: cliente, gerente, saúde, progresso e prazo.",
    href: "/api/reports/projects",
  },
  {
    title: "Cronograma",
    description: "Prazos, desvios, dias de atraso/adiantamento e estimativas por projeto.",
    href: "/api/reports/schedule",
  },
];

export default function RelatoriosPage() {
  return (
    <>
      <PageHeader title="Relatórios" description="Exportação de relatórios gerenciais em CSV" />

      <div className="grid gap-4 sm:grid-cols-2">
        {REPORTS.map((report) => (
          <Card key={report.href}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileSpreadsheet className="size-4 text-primary" />
                {report.title}
              </CardTitle>
              <CardDescription>{report.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button size="sm" variant="outline" render={<a href={report.href} download />}>
                <Download />
                Baixar CSV
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <p className="mt-6 text-xs text-muted-foreground">
        CSVs abrem direto no Excel/Google Sheets. Exportação em PDF e integração com Power BI estão
        planejadas para uma fase futura (ver README).
      </p>
    </>
  );
}
