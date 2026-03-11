import { Document, Page, Text, View, StyleSheet, pdf, Image } from '@react-pdf/renderer';
import pptxgen from 'pptxgenjs';
import html2canvas from 'html2canvas';

interface Initiative {
  id: string;
  title: string;
  description: string;
  status: string;
  progress: number;
  businessChallenge: number;
  businessChallengeTitle?: string;
  businessImpact: number;
  dueDate: string;
  team: string;
  linesOfBusiness?: string[];
}

interface ExportData {
  initiatives: Initiative[];
  matrixImageUrl?: string;
  tenantName?: string;
}

// PDF Styles
const pdfStyles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#ffffff',
    padding: 40,
    fontFamily: 'Helvetica',
  },
  header: {
    marginBottom: 30,
    borderBottomWidth: 2,
    borderBottomColor: '#14b8a6',
    paddingBottom: 15,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: '#64748b',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 10,
    backgroundColor: '#f1f5f9',
    padding: 8,
  },
  matrixImage: {
    width: '100%',
    height: 280,
    marginBottom: 20,
  },
  table: {
    width: '100%',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#14b8a6',
    padding: 8,
  },
  tableHeaderCell: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    padding: 6,
  },
  tableRowAlt: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    padding: 6,
    backgroundColor: '#f8fafc',
  },
  tableCell: {
    fontSize: 8,
    color: '#334155',
  },
  // Column widths (percentages)
  colChallenge: { width: '12%' },
  colInitiative: { width: '28%' },
  colPriority: { width: '15%' },
  colStatus: { width: '15%' },
  colLob: { width: '30%' },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: 9,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 10,
  },
  priorityHigh: {
    color: '#dc2626',
    fontWeight: 'bold',
  },
  priorityMedium: {
    color: '#d97706',
    fontWeight: 'bold',
  },
  priorityLow: {
    color: '#16a34a',
  },
});

const calculatePriority = (challenge: number, impact: number): { label: string; isHigh: boolean; isMedium: boolean } => {
  if (challenge === 0 || impact === 0) {
    return { label: 'Draft', isHigh: false, isMedium: false };
  }
  if (challenge > 2.5 && impact > 2.5) {
    return { label: 'Critical', isHigh: true, isMedium: false };
  }
  if (challenge <= 2.5 && impact > 2.5) {
    return { label: 'Priority', isHigh: false, isMedium: true };
  }
  if (challenge > 2.5 && impact <= 2.5) {
    return { label: 'Opportunistic', isHigh: false, isMedium: false };
  }
  return { label: 'Backlog', isHigh: false, isMedium: false };
};

const formatStatus = (status: string): string => {
  return status.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase());
};

// PDF Document Component
const InitiativesPDFDocument = ({ initiatives, matrixImageUrl, tenantName }: ExportData) => {
  // Sort by priority (challenge + impact descending)
  const sortedInitiatives = [...initiatives].sort((a, b) => {
    const scoreA = a.businessChallenge + a.businessImpact;
    const scoreB = b.businessChallenge + b.businessImpact;
    return scoreB - scoreA;
  });

  return (
    <Document>
      <Page size="A4" style={pdfStyles.page}>
        {/* Header */}
        <View style={pdfStyles.header}>
          <Text style={pdfStyles.title}>Initiative Roadmap</Text>
          <Text style={pdfStyles.subtitle}>
            {tenantName || 'Organization'} • Generated {new Date().toLocaleDateString()}
          </Text>
        </View>

        {/* Priority Matrix Image */}
        {matrixImageUrl && (
          <View style={pdfStyles.section}>
            <Text style={pdfStyles.sectionTitle}>Priority Matrix</Text>
            <Image src={matrixImageUrl} style={pdfStyles.matrixImage} />
          </View>
        )}

        {/* Initiative Table */}
        <View style={pdfStyles.section}>
          <Text style={pdfStyles.sectionTitle}>Initiative Summary</Text>
          
          <View style={pdfStyles.table}>
            {/* Table Header */}
            <View style={pdfStyles.tableHeader}>
              <View style={pdfStyles.colChallenge}>
                <Text style={pdfStyles.tableHeaderCell}>Challenge</Text>
              </View>
              <View style={pdfStyles.colInitiative}>
                <Text style={pdfStyles.tableHeaderCell}>Initiative</Text>
              </View>
              <View style={pdfStyles.colPriority}>
                <Text style={pdfStyles.tableHeaderCell}>Priority</Text>
              </View>
              <View style={pdfStyles.colStatus}>
                <Text style={pdfStyles.tableHeaderCell}>Status</Text>
              </View>
              <View style={pdfStyles.colLob}>
                <Text style={pdfStyles.tableHeaderCell}>Line of Business</Text>
              </View>
            </View>

            {/* Table Rows */}
            {sortedInitiatives.map((initiative, index) => {
              const priority = calculatePriority(initiative.businessChallenge, initiative.businessImpact);
              
              return (
                <View 
                  key={initiative.id} 
                  style={index % 2 === 0 ? pdfStyles.tableRow : pdfStyles.tableRowAlt}
                >
                  <View style={pdfStyles.colChallenge}>
                    <Text style={pdfStyles.tableCell}>{initiative.businessChallenge}/5</Text>
                  </View>
                  <View style={pdfStyles.colInitiative}>
                    <Text style={pdfStyles.tableCell}>{initiative.title}</Text>
                  </View>
                  <View style={pdfStyles.colPriority}>
                    <Text style={[
                      pdfStyles.tableCell,
                      priority.isHigh && pdfStyles.priorityHigh,
                      priority.isMedium && pdfStyles.priorityMedium,
                    ]}>
                      {priority.label}
                    </Text>
                  </View>
                  <View style={pdfStyles.colStatus}>
                    <Text style={pdfStyles.tableCell}>{formatStatus(initiative.status)}</Text>
                  </View>
                  <View style={pdfStyles.colLob}>
                    <Text style={pdfStyles.tableCell}>
                      {initiative.linesOfBusiness?.join(', ') || '—'}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Footer */}
        <Text style={pdfStyles.footer}>
          Confidential • {initiatives.length} Initiatives • Powered by Strategy Platform
        </Text>
      </Page>
    </Document>
  );
};

// Capture Priority Matrix as image
export const captureMatrixImage = async (matrixElementId: string): Promise<string | null> => {
  const element = document.getElementById(matrixElementId);
  if (!element) return null;

  try {
    const canvas = await html2canvas(element, {
      backgroundColor: '#ffffff',
      scale: 2,
      useCORS: true,
      logging: false,
    });
    return canvas.toDataURL('image/png');
  } catch (error) {
    console.error('Failed to capture matrix image:', error);
    return null;
  }
};

// Generate and download PDF
export const generateInitiativesPDF = async (data: ExportData): Promise<void> => {
  const blob = await pdf(<InitiativesPDFDocument {...data} />).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `initiative-roadmap-${new Date().toISOString().split('T')[0]}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
};

// Generate and download PowerPoint
export const generateInitiativesPPT = async (data: ExportData): Promise<void> => {
  const pptx = new pptxgen();
  
  // Set presentation properties
  pptx.author = 'Strategy Platform';
  pptx.title = 'Initiative Roadmap';
  pptx.subject = 'Strategic Initiatives Overview';

  // Define colors
  const primaryColor = '14b8a6';
  const darkColor = '0f172a';
  const lightGray = 'f1f5f9';

  // Sort initiatives by priority
  const sortedInitiatives = [...data.initiatives].sort((a, b) => {
    const scoreA = a.businessChallenge + a.businessImpact;
    const scoreB = b.businessChallenge + b.businessImpact;
    return scoreB - scoreA;
  });

  // Slide 1: Title
  const titleSlide = pptx.addSlide();
  titleSlide.addText('Initiative Roadmap', {
    x: 0.5,
    y: 2.5,
    w: 9,
    h: 1,
    fontSize: 44,
    fontFace: 'Arial',
    color: darkColor,
    bold: true,
  });
  titleSlide.addText(data.tenantName || 'Organization', {
    x: 0.5,
    y: 3.5,
    w: 9,
    h: 0.5,
    fontSize: 24,
    fontFace: 'Arial',
    color: '64748b',
  });
  titleSlide.addText(new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }), {
    x: 0.5,
    y: 4.1,
    w: 9,
    h: 0.4,
    fontSize: 16,
    fontFace: 'Arial',
    color: '94a3b8',
  });
  // Add accent bar
  titleSlide.addShape('rect', {
    x: 0.5,
    y: 2.3,
    w: 2,
    h: 0.08,
    fill: { color: primaryColor },
  });

  // Slide 2: Priority Matrix (if image available)
  if (data.matrixImageUrl) {
    const matrixSlide = pptx.addSlide();
    matrixSlide.addText('Priority Matrix', {
      x: 0.5,
      y: 0.3,
      w: 9,
      h: 0.6,
      fontSize: 28,
      fontFace: 'Arial',
      color: darkColor,
      bold: true,
    });
    matrixSlide.addImage({
      data: data.matrixImageUrl,
      x: 0.5,
      y: 1,
      w: 9,
      h: 5.5,
    });
  }

  // Slide 3+: Initiative Table (paginated if needed)
  const itemsPerSlide = 12;
  const pages = Math.ceil(sortedInitiatives.length / itemsPerSlide);

  for (let page = 0; page < pages; page++) {
    const tableSlide = pptx.addSlide();
    const pageInitiatives = sortedInitiatives.slice(page * itemsPerSlide, (page + 1) * itemsPerSlide);

    tableSlide.addText(`Initiative Summary${pages > 1 ? ` (${page + 1}/${pages})` : ''}`, {
      x: 0.5,
      y: 0.3,
      w: 9,
      h: 0.6,
      fontSize: 28,
      fontFace: 'Arial',
      color: darkColor,
      bold: true,
    });

    // Build table data
    const tableData: pptxgen.TableRow[] = [
      // Header row
      [
        { text: 'Challenge', options: { fill: { color: primaryColor }, color: 'FFFFFF', bold: true, fontSize: 10 } },
        { text: 'Initiative', options: { fill: { color: primaryColor }, color: 'FFFFFF', bold: true, fontSize: 10 } },
        { text: 'Priority', options: { fill: { color: primaryColor }, color: 'FFFFFF', bold: true, fontSize: 10 } },
        { text: 'Status', options: { fill: { color: primaryColor }, color: 'FFFFFF', bold: true, fontSize: 10 } },
        { text: 'Line of Business', options: { fill: { color: primaryColor }, color: 'FFFFFF', bold: true, fontSize: 10 } },
      ],
    ];

    // Data rows
    pageInitiatives.forEach((initiative, index) => {
      const priority = calculatePriority(initiative.businessChallenge, initiative.businessImpact);
      const rowFill = index % 2 === 0 ? 'FFFFFF' : lightGray;
      const priorityColor = priority.isHigh ? 'dc2626' : priority.isMedium ? 'd97706' : '334155';

      tableData.push([
        { text: `${initiative.businessChallenge}/5`, options: { fill: { color: rowFill }, fontSize: 9 } },
        { text: initiative.title, options: { fill: { color: rowFill }, fontSize: 9 } },
        { text: priority.label, options: { fill: { color: rowFill }, fontSize: 9, color: priorityColor, bold: priority.isHigh || priority.isMedium } },
        { text: formatStatus(initiative.status), options: { fill: { color: rowFill }, fontSize: 9 } },
        { text: initiative.linesOfBusiness?.join(', ') || '—', options: { fill: { color: rowFill }, fontSize: 9 } },
      ]);
    });

    tableSlide.addTable(tableData, {
      x: 0.3,
      y: 1,
      w: 9.4,
      colW: [0.8, 3, 1.2, 1.2, 3.2],
      border: { type: 'solid', pt: 0.5, color: 'e2e8f0' },
      fontFace: 'Arial',
    });

    // Footer
    tableSlide.addText(`${data.initiatives.length} Initiatives • Confidential`, {
      x: 0.5,
      y: 6.8,
      w: 9,
      h: 0.3,
      fontSize: 10,
      fontFace: 'Arial',
      color: '94a3b8',
      align: 'center',
    });
  }

  // Generate and download
  const fileName = `initiative-roadmap-${new Date().toISOString().split('T')[0]}.pptx`;
  await pptx.writeFile({ fileName });
};
