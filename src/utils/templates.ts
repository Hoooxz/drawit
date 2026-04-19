const MODEL_PREFIX =
  '<mxGraphModel dx="1426" dy="794" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1600" pageHeight="1200" math="0" shadow="0"><root><mxCell id="0" /><mxCell id="1" parent="0" />'

const MODEL_SUFFIX = '</root></mxGraphModel>'

export function blankDiagram(): string {
  return `${MODEL_PREFIX}${MODEL_SUFFIX}`
}

export function architectureTemplate(): string {
  return [
    MODEL_PREFIX,
    '<mxCell id="client" value="Client" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#dbeafe;strokeColor=#2563eb;" vertex="1" parent="1"><mxGeometry x="80" y="140" width="160" height="70" as="geometry" /></mxCell>',
    '<mxCell id="gateway" value="API Gateway" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#bfdbfe;strokeColor=#1d4ed8;" vertex="1" parent="1"><mxGeometry x="320" y="140" width="180" height="70" as="geometry" /></mxCell>',
    '<mxCell id="service" value="Application Service" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#dcfce7;strokeColor=#16a34a;" vertex="1" parent="1"><mxGeometry x="600" y="140" width="220" height="70" as="geometry" /></mxCell>',
    '<mxCell id="database" value="Database" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#fee2e2;strokeColor=#dc2626;" vertex="1" parent="1"><mxGeometry x="920" y="140" width="180" height="70" as="geometry" /></mxCell>',
    '<mxCell id="edge-client-gateway" value="" style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;" edge="1" parent="1" source="client" target="gateway"><mxGeometry relative="1" as="geometry" /></mxCell>',
    '<mxCell id="edge-gateway-service" value="" style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;" edge="1" parent="1" source="gateway" target="service"><mxGeometry relative="1" as="geometry" /></mxCell>',
    '<mxCell id="edge-service-database" value="" style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;" edge="1" parent="1" source="service" target="database"><mxGeometry relative="1" as="geometry" /></mxCell>',
    MODEL_SUFFIX,
  ].join('')
}

export function flowchartTemplate(): string {
  return [
    MODEL_PREFIX,
    '<mxCell id="start" value="Start" style="ellipse;whiteSpace=wrap;html=1;fillColor=#dcfce7;strokeColor=#16a34a;" vertex="1" parent="1"><mxGeometry x="140" y="80" width="120" height="60" as="geometry" /></mxCell>',
    '<mxCell id="process" value="Process Request" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#dbeafe;strokeColor=#2563eb;" vertex="1" parent="1"><mxGeometry x="120" y="190" width="160" height="70" as="geometry" /></mxCell>',
    '<mxCell id="decision" value="Approved?" style="rhombus;whiteSpace=wrap;html=1;fillColor=#fef3c7;strokeColor=#d97706;" vertex="1" parent="1"><mxGeometry x="110" y="330" width="180" height="90" as="geometry" /></mxCell>',
    '<mxCell id="end" value="End" style="ellipse;whiteSpace=wrap;html=1;fillColor=#fee2e2;strokeColor=#dc2626;" vertex="1" parent="1"><mxGeometry x="140" y="470" width="120" height="60" as="geometry" /></mxCell>',
    '<mxCell id="edge-start-process" value="" style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;" edge="1" parent="1" source="start" target="process"><mxGeometry relative="1" as="geometry" /></mxCell>',
    '<mxCell id="edge-process-decision" value="" style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;" edge="1" parent="1" source="process" target="decision"><mxGeometry relative="1" as="geometry" /></mxCell>',
    '<mxCell id="edge-decision-end" value="Yes" style="edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;" edge="1" parent="1" source="decision" target="end"><mxGeometry relative="1" as="geometry" /></mxCell>',
    MODEL_SUFFIX,
  ].join('')
}
