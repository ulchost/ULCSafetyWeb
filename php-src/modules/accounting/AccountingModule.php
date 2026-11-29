<?php
declare(strict_types=1);

namespace ULC\Modules\Accounting;

use PDO;

class AccountingModule
{
    public static function getProfitLossSummary(PDO $db): array
    {
        $sales = (float)$db->query("SELECT COALESCE(SUM(total_amount),0) FROM sales WHERE status = 'active'")->fetchColumn();
        $collections = (float)$db->query("SELECT COALESCE(SUM(amount),0) FROM collections WHERE status = 'active'")->fetchColumn();
        $expenses = (float)$db->query("SELECT COALESCE(SUM(amount),0) FROM expenses WHERE status = 'active'")->fetchColumn();

        return [
            'grossSalesRevenue' => round($sales, 2),
            'collectedCashRevenue' => round($collections, 2),
            'totalExpenses' => round($expenses, 2),
            'accrualNetProfit' => round($sales - $expenses, 2),
            'cashFlowNet' => round($collections - $expenses, 2),
            'methodologyNote' => 'Ön muhasebe özeti: İptal/ters kayıt edilmemiş aktif satış ve gider kayıtlarına göre hesaplanır; resmi mali müşavirlik veya e-fatura beyanı yerine geçmez.',
        ];
    }
}
