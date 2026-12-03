"use client";
import React, { useState } from "react";
import { Page, Text, View, Document, StyleSheet, Font, pdf, Image } from "@react-pdf/renderer";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { getOrderInvoiceDataApi } from "@/lib/services/operations/OrderApi";
import { toast } from "sonner";

// Register Inter font (keep font files in /public/fonts)
Font.register({
  family: "Inter",
  fonts: [
    { src: "/fonts/Inter-Regular.ttf", fontWeight: 400 },
    { src: "/fonts/Inter-Medium.ttf", fontWeight: 500 },
    { src: "/fonts/Inter-SemiBold.ttf", fontWeight: 600 },
  ],
});

// Prevent awkward mid-word hyphenation breaks
Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  // Page & Top Title
  page: { padding: 12, fontSize: 9, fontFamily: "Inter", lineHeight: 1.2 },
  topTitleRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginBottom: 6 },
  topTitle: { fontSize: 12, fontWeight: 700, textAlign: "center", width: "100%" },

  // Header Box (Seller Info + Logo on Left, Invoice No. & Date on Right)
  headerBox: { flexDirection: "row", borderWidth: 1, padding: 4, marginBottom: 6 },
  headerLeft: {
    width: "62%",
    paddingRight: 4,
    borderRightWidth: 1,
    borderStyle: "solid",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "stretch",
  },
  headerCompanyInfo: { flex: 1, paddingRight: 6, justifyContent: "center" },
  headerLogoWrap: { width: 86, alignItems: "center", justifyContent: "center" },
  headerLogo: { width: 82, height: 82, objectFit: "cover", borderRadius: 3 },
  headerRight: { width: "38%", paddingLeft: 5, justifyContent: "space-between" },
  sellerName: { fontSize: 13, fontWeight: 700, marginBottom: 3 },
  smallText: { fontSize: 9 },
  smallText2: { fontSize: 9, textTransform: "uppercase" },
  invoiceSmallBox: { borderWidth: 1, borderStyle: "solid", paddingVertical: 4, paddingHorizontal: 6, marginBottom: 4 },
  invoiceLabel: { fontSize: 8, fontWeight: 600, marginBottom: 1 },

  // Bill To Box
  billBox: { borderWidth: 1, marginBottom: 6, padding: 6, flexDirection: "row" },
  billLeft: { width: "62%", paddingRight: 6, borderRightWidth: 1, borderStyle: "solid" },
  billRight: { width: "38%", paddingLeft: 6 },
  billHeading: { fontWeight: 700, marginBottom: 4 },

  // Items Table
  table: { borderWidth: 1, borderStyle: "solid", borderRightWidth: 0, borderBottomWidth: 0, marginBottom: 6 },
  tableRow: { flexDirection: "row", borderBottomWidth: 1, borderStyle: "solid" },
  tableCell: { padding: 4, borderRightWidth: 1, borderStyle: "solid", textAlign: "center", fontSize: 9 },
  tableHeaderCell: { backgroundColor: "#eee", fontWeight: 700 },

  // Summary & Totals Split
  summaryRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  lowerSplit: { flexDirection: "row", marginTop: 4 },
  lowerLeft: { width: "62%", padding: 6, borderWidth: 1, borderRightWidth: 0, borderStyle: "solid" },
  lowerRight: { width: "38%", padding: 6, borderWidth: 1, borderStyle: "solid" },

  // HSN/SAC Tax Breakdown Table
  taxTable: { borderWidth: 1, borderStyle: "solid", marginTop: 6 },
  taxRow: { flexDirection: "row", borderBottomWidth: 1, borderStyle: "solid" },
  taxCell: { padding: 6, borderRightWidth: 1, borderStyle: "solid", fontSize: 9, textAlign: "center" },

  // Terms & Signatory
  bottomSection: { flexDirection: "row", marginTop: 8 },
  bottomLeft: { width: "74%", borderWidth: 1, borderStyle: "solid", padding: 6 },
  bottomRight: { width: "26%", borderWidth: 1, borderStyle: "solid", padding: 12, alignItems: "center", justifyContent: "center" },
  smallNote: { fontSize: 8, marginBottom: 4 },
  footerText: { fontSize: 8, textAlign: "center", marginTop: 6 },
});

const fmt = (val) => Number(val || 0).toFixed(2);

/**
 * Pure GST Tax Invoice PDF Renderer for Website.
 * Consumes pre-calculated JSON from `GET /api/v1/orders/:id/invoice-data`.
 */
const WebsiteGSTBillDocument = ({ invoice }) => {
  const {
    invoiceNo,
    invoiceDate,
    seller,
    buyer,
    isIntraState,
    hasItemDiscount,
    hasOrderDiscount,
    hasAnyDiscount,
    items = [],
    taxTable = [],
    summary = {},
  } = invoice;

  const showDiscountColumn = Boolean(hasAnyDiscount ?? (hasItemDiscount || hasOrderDiscount));

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Top Title */}
        <View style={styles.topTitleRow}>
          <Text style={styles.topTitle}>TAX INVOICE</Text>
        </View>

        {/* Header Box: Seller Info + Open Box B2B Logo + Invoice Meta */}
        <View style={styles.headerBox}>
          <View style={styles.headerLeft}>
            <View style={styles.headerCompanyInfo}>
              <Text style={styles.sellerName}>{seller.name}</Text>
              <Text style={styles.smallText}>{seller.addressLine1}</Text>
              <Text style={styles.smallText}>{seller.addressLine2}</Text>
              <Text style={styles.smallText}>Contact : {seller.contact}</Text>
              <Text style={styles.smallText}>Email : {seller.email}</Text>
              <Text style={{ ...styles.smallText, marginTop: 6, fontWeight: 600 }}>GSTIN : {seller.gstin}</Text>
            </View>
            <View style={styles.headerLogoWrap}>
              <Image src="/logo.png" style={styles.headerLogo} />
            </View>
          </View>

          <View style={styles.headerRight}>
            <View style={styles.invoiceSmallBox}>
              <Text style={styles.invoiceLabel}>Invoice No.</Text>
              <Text>{invoiceNo}</Text>
            </View>
            <View style={{ ...styles.invoiceSmallBox, marginBottom: 0 }}>
              <Text style={styles.invoiceLabel}>Date</Text>
              <Text>{invoiceDate}</Text>
            </View>
          </View>
        </View>

        {/* Bill To Box */}
        <View style={styles.billBox}>
          <View style={styles.billLeft}>
            <Text style={styles.billHeading}>Bill To :</Text>
            <Text style={{ fontWeight: 700 }}>{buyer.name}</Text>
            <Text style={styles.smallText}>{buyer.address}</Text>
            <Text style={styles.smallText}>Contact: {buyer.phoneNo}</Text>
            {buyer.gst ? <Text style={styles.smallText2}>GST: {buyer.gst}</Text> : null}
          </View>
          <View style={styles.billRight} />
        </View>

        {/* Items Table */}
        <View style={styles.table}>
          {showDiscountColumn ? (
            <>
              <View style={{ ...styles.tableRow, ...styles.tableHeaderCell }}>
                <Text style={{ ...styles.tableCell, width: "6%" }}>S.No.</Text>
                <Text style={{ ...styles.tableCell, width: "36%", textAlign: "left" }}>PARTICULARS</Text>
                <Text style={{ ...styles.tableCell, width: "11%" }}>HSN/SAC</Text>
                <Text style={{ ...styles.tableCell, width: "7%" }}>QTY</Text>
                <Text style={{ ...styles.tableCell, width: "11%" }}>UNIT PRICE</Text>
                <Text style={{ ...styles.tableCell, width: "11%" }}>DISC</Text>
                <Text style={{ ...styles.tableCell, width: "7%" }}>GST</Text>
                <Text style={{ ...styles.tableCell, width: "11%" }}>AMOUNT</Text>
              </View>
              {items.map((item, idx) => {
                const lineDisc = Number(item.totalDiscountExcl ?? item.itemDiscountExcl ?? 0);
                return (
                  <View style={styles.tableRow} key={idx}>
                    <Text style={{ ...styles.tableCell, width: "6%" }}>{item.sNo}</Text>
                    <Text style={{ ...styles.tableCell, width: "36%", textAlign: "left" }}>{item.name}</Text>
                    <Text style={{ ...styles.tableCell, width: "11%" }}>{item.hsn}</Text>
                    <Text style={{ ...styles.tableCell, width: "7%" }}>{item.quantity}</Text>
                    <Text style={{ ...styles.tableCell, width: "11%" }}>{fmt(item.grossUnitExcl)}</Text>
                    <Text style={{ ...styles.tableCell, width: "11%" }}>{lineDisc > 0 ? fmt(lineDisc) : "-"}</Text>
                    <Text style={{ ...styles.tableCell, width: "7%" }}>{item.gstRate}%</Text>
                    <Text style={{ ...styles.tableCell, width: "11%" }}>{fmt(item.taxableValue)}</Text>
                  </View>
                );
              })}
              <View style={{ ...styles.tableRow, borderBottomWidth: 1 }}>
                <Text style={{ ...styles.tableCell, width: "6%" }} />
                <Text style={{ ...styles.tableCell, width: "36%", textAlign: "left", fontWeight: 700 }}>TOTAL</Text>
                <Text style={{ ...styles.tableCell, width: "11%" }} />
                <Text style={{ ...styles.tableCell, width: "7%" }}>{summary.totalQty}</Text>
                <Text style={{ ...styles.tableCell, width: "11%" }} />
                <Text style={{ ...styles.tableCell, width: "11%", fontWeight: 700 }}>
                  {Number(summary.totalDiscountExcl || 0) > 0 ? fmt(summary.totalDiscountExcl) : ""}
                </Text>
                <Text style={{ ...styles.tableCell, width: "7%" }} />
                <Text style={{ ...styles.tableCell, width: "11%", fontWeight: 700 }}>{fmt(summary.subTotal)}</Text>
              </View>
            </>
          ) : (
            <>
              <View style={{ ...styles.tableRow, ...styles.tableHeaderCell }}>
                <Text style={{ ...styles.tableCell, width: "6%" }}>S.No.</Text>
                <Text style={{ ...styles.tableCell, width: "44%", textAlign: "left" }}>PARTICULARS</Text>
                <Text style={{ ...styles.tableCell, width: "12%" }}>HSN/SAC</Text>
                <Text style={{ ...styles.tableCell, width: "8%" }}>QTY</Text>
                <Text style={{ ...styles.tableCell, width: "11%" }}>UNIT PRICE</Text>
                <Text style={{ ...styles.tableCell, width: "8%" }}>GST</Text>
                <Text style={{ ...styles.tableCell, width: "11%" }}>AMOUNT</Text>
              </View>
              {items.map((item, idx) => (
                <View style={styles.tableRow} key={idx}>
                  <Text style={{ ...styles.tableCell, width: "6%" }}>{item.sNo}</Text>
                  <Text style={{ ...styles.tableCell, width: "44%", textAlign: "left" }}>{item.name}</Text>
                  <Text style={{ ...styles.tableCell, width: "12%" }}>{item.hsn}</Text>
                  <Text style={{ ...styles.tableCell, width: "8%" }}>{item.quantity}</Text>
                  <Text style={{ ...styles.tableCell, width: "11%" }}>{fmt(item.netUnitExcl)}</Text>
                  <Text style={{ ...styles.tableCell, width: "8%" }}>{item.gstRate}%</Text>
                  <Text style={{ ...styles.tableCell, width: "11%" }}>{fmt(item.taxableValue)}</Text>
                </View>
              ))}
              <View style={{ ...styles.tableRow, borderBottomWidth: 1 }}>
                <Text style={{ ...styles.tableCell, width: "6%" }} />
                <Text style={{ ...styles.tableCell, width: "44%", textAlign: "left", fontWeight: 700 }}>TOTAL</Text>
                <Text style={{ ...styles.tableCell, width: "12%" }} />
                <Text style={{ ...styles.tableCell, width: "8%" }}>{summary.totalQty}</Text>
                <Text style={{ ...styles.tableCell, width: "11%" }} />
                <Text style={{ ...styles.tableCell, width: "8%" }} />
                <Text style={{ ...styles.tableCell, width: "11%", fontWeight: 700 }}>{fmt(summary.subTotal)}</Text>
              </View>
            </>
          )}
        </View>

        {/* Summary Split Above Tax Table */}
        <View style={styles.lowerSplit}>
          <View style={styles.lowerLeft}>
            <Text style={{ fontWeight: 700, marginBottom: 4 }}>Delivery Terms :</Text>
          </View>
          <View style={styles.lowerRight}>
            <View style={styles.summaryRow}>
              <Text>Sub Total</Text>
              <Text>₹ {fmt(summary.subTotal)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>Tax Amount (+)</Text>
              <Text>₹ {fmt(summary.totalTaxAmount)}</Text>
            </View>
            {Math.abs(Number(summary.roundOff || 0)) >= 0.005 && (
              <View style={{ ...styles.summaryRow, marginBottom: 0 }}>
                <Text>{summary.roundOff >= 0 ? "Round Off (+)" : "Round Off (-)"}</Text>
                <Text>₹ {fmt(Math.abs(summary.roundOff))}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Amount in Words & Totals Split */}
        <View style={{ ...styles.lowerSplit, marginTop: 0 }}>
          <View style={{ ...styles.lowerLeft, borderTopWidth: 0 }}>
            <Text style={{ fontWeight: 700, marginBottom: 4 }}>Amount in Words :</Text>
            <Text style={styles.smallText}>Amount (in words) : {summary.amountInWords}</Text>
          </View>
          <View style={{ ...styles.lowerRight, borderTopWidth: 0 }}>
            <View style={{ ...styles.summaryRow, fontWeight: 700 }}>
              <Text>TOTAL AMOUNT</Text>
              <Text>₹ {fmt(summary.totalAmount)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>Amount Paid</Text>
              <Text>₹ {fmt(summary.paidAmount)}</Text>
            </View>
            <View style={{ ...styles.summaryRow, marginBottom: 0 }}>
              <Text>Balance</Text>
              <Text>₹ {fmt(summary.balanceAmount)}</Text>
            </View>
          </View>
        </View>

        {/* HSN/SAC Grouped Tax Breakdown Table */}
        <View style={styles.taxTable}>
          {isIntraState ? (
            <>
              <View style={{ ...styles.taxRow, backgroundColor: "#eee" }}>
                <Text style={{ ...styles.taxCell, width: "16%", fontWeight: 700 }}>HSN/SAC</Text>
                <Text style={{ ...styles.taxCell, width: "20%", fontWeight: 700 }}>Taxable Amount</Text>
                <Text style={{ ...styles.taxCell, width: "10%", fontWeight: 700 }}>CGST %</Text>
                <Text style={{ ...styles.taxCell, width: "14%", fontWeight: 700 }}>CGST Amt</Text>
                <Text style={{ ...styles.taxCell, width: "10%", fontWeight: 700 }}>SGST %</Text>
                <Text style={{ ...styles.taxCell, width: "14%", fontWeight: 700 }}>SGST Amt</Text>
                <Text style={{ ...styles.taxCell, width: "16%", fontWeight: 700, borderRightWidth: 0 }}>Total Tax Amount</Text>
              </View>
              {taxTable.map((row, i) => (
                <View style={styles.taxRow} key={i}>
                  <Text style={{ ...styles.taxCell, width: "16%" }}>{row.hsn}</Text>
                  <Text style={{ ...styles.taxCell, width: "20%" }}>₹ {fmt(row.taxableValue)}</Text>
                  <Text style={{ ...styles.taxCell, width: "10%" }}>{row.cgstRate}%</Text>
                  <Text style={{ ...styles.taxCell, width: "14%" }}>₹ {fmt(row.cgstAmount)}</Text>
                  <Text style={{ ...styles.taxCell, width: "10%" }}>{row.sgstRate}%</Text>
                  <Text style={{ ...styles.taxCell, width: "14%" }}>₹ {fmt(row.sgstAmount)}</Text>
                  <Text style={{ ...styles.taxCell, width: "16%", borderRightWidth: 0 }}>₹ {fmt(row.totalTaxAmount)}</Text>
                </View>
              ))}
              <View style={{ ...styles.taxRow, borderBottomWidth: 0 }}>
                <Text style={{ ...styles.taxCell, width: "16%", fontWeight: 700 }}>Total</Text>
                <Text style={{ ...styles.taxCell, width: "20%", fontWeight: 700 }}>₹ {fmt(summary.subTotal)}</Text>
                <Text style={{ ...styles.taxCell, width: "10%" }}>-</Text>
                <Text style={{ ...styles.taxCell, width: "14%", fontWeight: 700 }}>₹ {fmt(summary.totalCgstAmount)}</Text>
                <Text style={{ ...styles.taxCell, width: "10%" }}>-</Text>
                <Text style={{ ...styles.taxCell, width: "14%", fontWeight: 700 }}>₹ {fmt(summary.totalSgstAmount)}</Text>
                <Text style={{ ...styles.taxCell, width: "16%", fontWeight: 700, borderRightWidth: 0 }}>₹ {fmt(summary.totalTaxAmount)}</Text>
              </View>
            </>
          ) : (
            <>
              <View style={{ ...styles.taxRow, backgroundColor: "#eee" }}>
                <Text style={{ ...styles.taxCell, width: "22%", fontWeight: 700 }}>HSN/SAC</Text>
                <Text style={{ ...styles.taxCell, width: "24%", fontWeight: 700 }}>Taxable Amount</Text>
                <Text style={{ ...styles.taxCell, width: "14%", fontWeight: 700 }}>IGST %</Text>
                <Text style={{ ...styles.taxCell, width: "20%", fontWeight: 700 }}>IGST Amount</Text>
                <Text style={{ ...styles.taxCell, width: "20%", fontWeight: 700, borderRightWidth: 0 }}>Total Tax Amount</Text>
              </View>
              {taxTable.map((row, i) => (
                <View style={styles.taxRow} key={i}>
                  <Text style={{ ...styles.taxCell, width: "22%" }}>{row.hsn}</Text>
                  <Text style={{ ...styles.taxCell, width: "24%" }}>₹ {fmt(row.taxableValue)}</Text>
                  <Text style={{ ...styles.taxCell, width: "14%" }}>{row.igstRate}%</Text>
                  <Text style={{ ...styles.taxCell, width: "20%" }}>₹ {fmt(row.igstAmount)}</Text>
                  <Text style={{ ...styles.taxCell, width: "20%", borderRightWidth: 0 }}>₹ {fmt(row.totalTaxAmount)}</Text>
                </View>
              ))}
              <View style={{ ...styles.taxRow, borderBottomWidth: 0 }}>
                <Text style={{ ...styles.taxCell, width: "22%", fontWeight: 700 }}>Total</Text>
                <Text style={{ ...styles.taxCell, width: "24%", fontWeight: 700 }}>₹ {fmt(summary.subTotal)}</Text>
                <Text style={{ ...styles.taxCell, width: "14%" }}>-</Text>
                <Text style={{ ...styles.taxCell, width: "20%", fontWeight: 700 }}>₹ {fmt(summary.totalIgstAmount)}</Text>
                <Text style={{ ...styles.taxCell, width: "20%", fontWeight: 700, borderRightWidth: 0 }}>₹ {fmt(summary.totalTaxAmount)}</Text>
              </View>
            </>
          )}
        </View>

        {/* Terms / Declaration & Signatory */}
        <View style={styles.bottomSection}>
          <View style={styles.bottomLeft}>
            <Text style={{ fontWeight: 700, marginBottom: 6 }}>Terms / Declaration</Text>
            <Text style={styles.smallNote}>1. Goods once sold will not be taken back or exchange</Text>
            <Text style={styles.smallNote}>2. New Pinnacle Enterprises will not be responsible for any warranty</Text>
            <Text style={styles.smallNote}>3. All products are checked before dispatch; any physical damage or missing item must be reported at the time of delivery.</Text>
            <Text style={styles.smallNote}>4. The buyer is responsible for verifying the product quantity, and condition before accepting the goods.</Text>
            <Text style={styles.smallNote}>5. New Pinnacle Enterprises will not be liable for any loss, damage, or delay caused during transportation by third-party courier or logistics providers.</Text>
            <Text style={styles.smallNote}>6. Payment must be made as per agreed terms; any delay in payment may attract additional charges or cancellation of future orders.</Text>
            <Text style={styles.smallNote}>7. All the disputes are subject to delhi jurisdiction only</Text>
          </View>
          <View style={styles.bottomRight}>
            <Text style={{ fontWeight: 700, textAlign: "center", fontSize: 8.5 }}>For, New Pinnacle Enterprises</Text>
            <Text style={{ marginTop: 28 }}> </Text>
            <Text style={{ marginTop: 8, fontSize: 9, textAlign: "center" }}>Authorised Signatory</Text>
          </View>
        </View>

        <Text style={styles.footerText}>This is a computer generated invoice and does not require signature</Text>
      </Page>
    </Document>
  );
};

export default function GSTBillDownload({ order, accessToken, className = "" }) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    setLoading(true);
    try {
      const res = await getOrderInvoiceDataApi(order._id || order.orderId, accessToken);
      if (!res.success || !res.data) {
        toast.error(res.error || "Failed to fetch tax bill");
        return;
      }
      const blob = await pdf(<WebsiteGSTBillDocument invoice={res.data} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${res.data.invoiceNo || `GST_${order.orderId}`}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to generate GST Bill PDF:", err);
      toast.error("Failed to download bill");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={loading}
      onClick={handleDownload}
      className={className || "h-8 text-xs font-semibold cursor-pointer gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50"}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
      Download Bill
    </Button>
  );
}
