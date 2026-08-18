import { Card, Row, Col } from "react-bootstrap";
import "./CardCheck.css";

const CardCheck = ({ title, icon, content, onSelect, isSelected }) => {
  const handleSelect = () => {
    onSelect(title);
  };

  return (
    <div>
      <Card
        onClick={handleSelect}
        style={{
          borderColor: isSelected ? "blue" : "white",
          boxShadow: isSelected
            ? "0px 4px 8px rgba(0, 0, 245, 0.25)"
            : "0px 4px 8px rgba(0, 0, 0, 0.1)",
          cursor: "pointer",
          position: "relative",
        }}
      >
        <Card.Body>
          <Row>
            <Col xs={2}>
              <img src={icon} alt={title} style={{ width: "150%" }} />
            </Col>
            <Col xs={10}>
              <h5>{title}</h5>
              <p>{content}</p>
            </Col>
          </Row>
          {isSelected ?
            <div style={{ position: "absolute", top: "10px", right: "10px" }}>
              <input type="checkbox" checked readOnly className="ui-checkbox" />
            </div>
            :
            <>
            </>
          }
        </Card.Body>
      </Card>
    </div>
  );
};

export default CardCheck;
