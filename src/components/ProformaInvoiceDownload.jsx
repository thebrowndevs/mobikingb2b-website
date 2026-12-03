"use client";
import React, { useState } from "react";
import { Page, Text, View, Document, StyleSheet, Font, pdf, Image } from "@react-pdf/renderer";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { getOrderProformaDataApi } from "@/lib/services/operations/OrderApi";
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

// Prevent mid-word hyphenation breaks
Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: { padding: 16, fontSize: 8.5, fontFamily: "Inter", lineHeight: 1.25 },
  outerFrame: { borderWidth: 1, borderColor: "#000", borderStyle: "solid" },

  // Top Header
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderColor: "#000",
  },
  logoCol: { width: 82, alignItems: "center", justifyContent: "center" },
  logoImg: { width: 72, height: 72, objectFit: "cover", borderRadius: 3 },
  centerHeaderCol: { flex: 1, alignItems: "center", paddingHorizontal: 8 },
  companyTitle: { fontSize: 10.5, fontWeight: 700, textAlign: "center", marginBottom: 2 },
  companySub: { fontSize: 8.5, fontWeight: 600, textAlign: "center", marginBottom: 1 },
  brandHeading: { fontSize: 11, fontWeight: 700, textAlign: "center", marginTop: 4 },
  docTitle: { fontSize: 11, fontWeight: 700, textAlign: "center", marginTop: 1 },

  // Meta Strip
  metaRow: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#000" },
  metaCell: { paddingVertical: 4, paddingHorizontal: 6, borderRightWidth: 1, borderColor: "#000", fontSize: 8.5, fontWeight: 700 },

  // Bill To & Shipping Details
  partyHeaderRow: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#000", marginTop: 6, borderTopWidth: 1 },
  partyHeaderCell: { width: "50%", paddingVertical: 4, paddingHorizontal: 6, fontWeight: 700, fontSize: 9 },
  partyRow: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#000" },
  partyCellLeft: { width: "50%", paddingVertical: 3.5, paddingHorizontal: 6, borderRightWidth: 1, borderColor: "#000", fontSize: 8.5 },
  partyCellRight: { width: "50%", paddingVertical: 3.5, paddingHorizontal: 6, fontSize: 8.5 },

  // Items Table
  itemsHeaderRow: { flexDirection: "row", backgroundColor: "#000", color: "#fff", marginTop: 6 },
  itemsHeaderCell: { paddingVertical: 5, paddingHorizontal: 4, fontSize: 8.5, fontWeight: 700, textAlign: "center", borderRightWidth: 1, borderColor: "#333" },
  itemRow: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#000" },
  itemCell: { paddingVertical: 4, paddingHorizontal: 5, fontSize: 8.5, borderRightWidth: 1, borderColor: "#000" },

  // Box Dimension & Summary
  dimSummaryRow: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#000" },
  dimSubCell: { paddingVertical: 4, paddingHorizontal: 5, borderRightWidth: 1, borderColor: "#000", fontSize: 8.5, fontWeight: 700 },
  grayFill: { backgroundColor: "#d1d5db" },
  blueFill: { backgroundColor: "#bfdbfe" },

  // Payment Details Table
  paymentSectionTitle: { fontSize: 9, fontWeight: 700, paddingVertical: 5, paddingHorizontal: 6, marginTop: 6 },
  paymentHeaderRow: { flexDirection: "row", backgroundColor: "#000", color: "#fff" },
  paymentHeaderCell: { paddingVertical: 5, paddingHorizontal: 4, fontSize: 8.5, fontWeight: 700, textAlign: "center", borderRightWidth: 1, borderColor: "#333" },
  paymentRow: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#000" },
  paymentCell: { paddingVertical: 4, paddingHorizontal: 5, fontSize: 8.5, borderRightWidth: 1, borderColor: "#000", textAlign: "center" },

  // Footer
  footerBar: { paddingVertical: 5, textAlign: "center", fontSize: 9, fontWeight: 700 },
});

const fmt = (val) => Number(val || 0).toFixed(2);

/**
 * Pure Proforma Invoice PDF Renderer for Website.
 * Consumes pre-calculated JSON from `GET /api/v1/orders/:id/proforma-data`.
 */
const WebsiteProformaDocument = ({ data }) => {
  const {
    seller = {},
    meta = {},
    billTo = {},
    shippingDetails = {},
    items = [],
    boxDimensions = {},
    summary = {},
    payments = [],
    footer = "OPEN BOX B2B | India's Trusted B2B Partner",
  } = data;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.outerFrame}>
          {/* 1. Top Header */}
          <View style={styles.topHeader}>
            <View style={styles.logoCol}>
              <Image src="/logo.png" style={styles.logoImg} />
            </View>
            <View style={styles.centerHeaderCol}>
              <Text style={styles.companyTitle}>{seller.name}</Text>
              <Text style={styles.companySub}>GSTIN : {seller.gstin}</Text>
              <Text style={styles.companySub}>{seller.addressLine1}</Text>
              <Text style={styles.companySub}>{seller.addressLine2}</Text>
              <Text style={styles.companySub}>{seller.contact}</Text>
              <Text style={styles.brandHeading}>{seller.brand || "OPEN BOX B2B"}</Text>
              <Text style={styles.docTitle}>{seller.title || "PROFORMA INVOICE"}</Text>
            </View>
            <View style={styles.logoCol} />
          </View>

          {/* 2. Order Meta Strip */}
          <View style={styles.metaRow}>
            <Text style={{ ...styles.metaCell, width: "38%" }}>Order No (Shipping) - {meta.orderNoShipping}</Text>
            <Text style={{ ...styles.metaCell, width: "37%" }}>Bill No - {meta.billNo}</Text>
            <Text style={{ ...styles.metaCell, width: "25%", borderRightWidth: 0 }}>Date: {meta.date}</Text>
          </View>

          {/* 3. Bill To & Shipping Details */}
          <View style={styles.partyHeaderRow}>
            <Text style={{ ...styles.partyHeaderCell, borderRightWidth: 1, borderColor: "#000" }}>Bill To</Text>
            <Text style={styles.partyHeaderCell}>Shipping Details</Text>
          </View>
          <View style={styles.partyRow}>
            <Text style={styles.partyCellLeft}>Name: {billTo.name}</Text>
            <Text style={styles.partyCellRight}>Name: {shippingDetails.name}</Text>
          </View>
          <View style={styles.partyRow}>
            <Text style={styles.partyCellLeft}>Company Name : {billTo.companyName || "N/A"}</Text>
            <Text style={styles.partyCellRight}>Address: {shippingDetails.address}</Text>
          </View>
          <View style={styles.partyRow}>
            <Text style={styles.partyCellLeft}>GSTIN: {billTo.gstin}</Text>
            <Text style={styles.partyCellRight}>City: {shippingDetails.city || "N/A"}</Text>
          </View>
          <View style={styles.partyRow}>
            <Text style={styles.partyCellLeft}>Address : {billTo.address}</Text>
            <Text style={styles.partyCellRight}>State - {shippingDetails.state || "N/A"}</Text>
          </View>
          <View style={styles.partyRow}>
            <Text style={styles.partyCellLeft}>City, State, ZIP Code: {billTo.cityStateZip || "N/A"}</Text>
            <Text style={styles.partyCellRight}>Pin: {shippingDetails.pin || "N/A"}</Text>
          </View>
          <View style={styles.partyRow}>
            <Text style={styles.partyCellLeft}>Pin: {billTo.pin || "N/A"}</Text>
            <Text style={styles.partyCellRight}>Ph No - {shippingDetails.phone}</Text>
          </View>
          <View style={styles.partyRow}>
            <Text style={styles.partyCellLeft}>Phone: {billTo.phone}</Text>
            <Text style={styles.partyCellRight}>Email - {shippingDetails.email}</Text>
          </View>

          {/* 4. Items Table */}
          <View style={styles.itemsHeaderRow}>
            <Text style={{ ...styles.itemsHeaderCell, width: "8%" }}>S. No.</Text>
            <Text style={{ ...styles.itemsHeaderCell, width: "37%" }}>Description</Text>
            <Text style={{ ...styles.itemsHeaderCell, width: "17%" }}>Colour</Text>
            <Text style={{ ...styles.itemsHeaderCell, width: "11%" }}>Quantity</Text>
            <Text style={{ ...styles.itemsHeaderCell, width: "13%" }}>Price (₹)</Text>
            <Text style={{ ...styles.itemsHeaderCell, width: "14%", borderRightWidth: 0 }}>Total (₹)</Text>
          </View>
          {items.map((item, idx) => (
            <View style={styles.itemRow} key={idx}>
              <Text style={{ ...styles.itemCell, width: "8%", textAlign: "center", fontWeight: 700 }}>{item.sNo}</Text>
              <Text style={{ ...styles.itemCell, width: "37%", fontWeight: 600 }}>{item.description}</Text>
              <Text style={{ ...styles.itemCell, width: "17%", textAlign: "center" }}>{item.colour || "-"}</Text>
              <Text style={{ ...styles.itemCell, width: "11%", textAlign: "right" }}>{item.quantity}</Text>
              <Text style={{ ...styles.itemCell, width: "13%", textAlign: "right" }}>{fmt(item.price)}</Text>
              <Text style={{ ...styles.itemCell, width: "14%", textAlign: "right", borderRightWidth: 0 }}>{fmt(item.total)}</Text>
            </View>
          ))}

          {/* 5. Box Dimensions & Summary */}
          <View style={styles.dimSummaryRow}>
            <Text style={{ ...styles.dimSubCell, width: "8%" }} />
            <Text style={{ ...styles.dimSubCell, width: "25%" }}>B</Text>
            <Text style={{ ...styles.dimSubCell, width: "25%" }}>H</Text>
            <Text style={{ ...styles.dimSubCell, width: "15%" }}>L</Text>
            <Text style={{ ...styles.dimSubCell, width: "13%" }}>Sub-Total</Text>
            <Text style={{ ...styles.dimSubCell, width: "14%", textAlign: "right", borderRightWidth: 0 }}>{fmt(summary.subTotal)}</Text>
          </View>
          <View style={styles.dimSummaryRow}>
            <Text style={{ ...styles.dimSubCell, width: "8%", fontSize: 7.5 }}>Box Dimension in CM</Text>
            <Text style={{ ...styles.dimSubCell, ...styles.grayFill, width: "25%", textAlign: "center" }}>{boxDimensions.b || "-"}</Text>
            <Text style={{ ...styles.dimSubCell, ...styles.grayFill, width: "25%", textAlign: "center" }}>{boxDimensions.h || "-"}</Text>
            <Text style={{ ...styles.dimSubCell, ...styles.grayFill, width: "15%", textAlign: "center" }}>{boxDimensions.l || "-"}</Text>
            <Text style={{ ...styles.dimSubCell, ...styles.blueFill, width: "13%" }}>Delivery Charge</Text>
            <Text style={{ ...styles.dimSubCell, ...styles.blueFill, width: "14%", textAlign: "right", borderRightWidth: 0 }}>{fmt(summary.deliveryCharge)}</Text>
          </View>
          <View style={styles.dimSummaryRow}>
            <Text style={{ ...styles.dimSubCell, width: "73%", borderRightWidth: 1 }} />
            <Text style={{ ...styles.dimSubCell, width: "13%" }}>Grand Total</Text>
            <Text style={{ ...styles.dimSubCell, width: "14%", textAlign: "right", borderRightWidth: 0 }}>{fmt(summary.grandTotal)}</Text>
          </View>
          <View style={styles.dimSummaryRow}>
            <Text style={{ ...styles.dimSubCell, width: "73%", borderRightWidth: 1 }} />
            <Text style={{ ...styles.dimSubCell, ...styles.blueFill, width: "13%" }}>Discount</Text>
            <Text style={{ ...styles.dimSubCell, ...styles.blueFill, width: "14%", textAlign: "right", borderRightWidth: 0 }}>{fmt(summary.discount)}</Text>
          </View>
          <View style={styles.dimSummaryRow}>
            <Text style={{ ...styles.dimSubCell, width: "73%", borderRightWidth: 1 }} />
            <Text style={{ ...styles.dimSubCell, width: "13%" }}>Net Total</Text>
            <Text style={{ ...styles.dimSubCell, width: "14%", textAlign: "right", borderRightWidth: 0 }}>{fmt(summary.netTotal)}</Text>
          </View>

          {/* 6. Payment Details */}
          <Text style={styles.paymentSectionTitle}>Payment Details</Text>
          <View style={styles.paymentHeaderRow}>
            <Text style={{ ...styles.paymentHeaderCell, width: "10%" }}>S. No.</Text>
            <Text style={{ ...styles.paymentHeaderCell, width: "40%" }}>Date</Text>
            <Text style={{ ...styles.paymentHeaderCell, width: "25%" }}>Mode of Payment</Text>
            <Text style={{ ...styles.paymentHeaderCell, width: "25%", borderRightWidth: 0 }}>Amount Received (₹)</Text>
          </View>
          {payments.length > 0 ? (
            payments.map((p, idx) => (
              <View style={styles.paymentRow} key={idx}>
                <Text style={{ ...styles.paymentCell, width: "10%" }}>{p.sNo}</Text>
                <Text style={{ ...styles.paymentCell, width: "40%" }}>{p.date}</Text>
                <Text style={{ ...styles.paymentCell, width: "25%" }}>{p.mode}</Text>
                <Text style={{ ...styles.paymentCell, width: "25%", textAlign: "right", borderRightWidth: 0 }}>{fmt(p.amount)}</Text>
              </View>
            ))
          ) : (
            <View style={styles.paymentRow}>
              <Text style={{ ...styles.paymentCell, width: "100%", borderRightWidth: 0 }}>No paid payments recorded yet</Text>
            </View>
          )}
          <View style={styles.paymentRow}>
            <Text style={{ ...styles.paymentCell, width: "50%", textAlign: "left", fontWeight: 700 }}>
              Balance Remaining: ₹ {fmt(summary.remainingBalance)}
            </Text>
            <Text style={{ ...styles.paymentCell, width: "25%", fontWeight: 700 }}>Total Paid</Text>
            <Text style={{ ...styles.paymentCell, width: "25%", textAlign: "right", fontWeight: 700, borderRightWidth: 0 }}>
              ₹ {fmt(summary.totalPaid)}
            </Text>
          </View>

          {/* 7. Footer */}
          <Text style={styles.footerBar}>{footer}</Text>
        </View>
      </Page>
    </Document>
  );
};

export default function ProformaInvoiceDownload({ order, accessToken, className = "" }) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    setLoading(true);
    try {
      const res = await getOrderProformaDataApi(order._id || order.orderId, accessToken);
      if (!res.success || !res.data) {
        toast.error(res.error || "Failed to fetch invoice");
        return;
      }
      const blob = await pdf(<WebsiteProformaDocument data={res.data} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Proforma_${order.orderId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to generate Proforma PDF:", err);
      toast.error("Failed to download invoice");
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
      className={className || "h-8 text-xs font-semibold cursor-pointer gap-1.5 border-indigo-200 text-indigo-700 hover:bg-indigo-50"}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
      Download Invoice
    </Button>
  );
}
