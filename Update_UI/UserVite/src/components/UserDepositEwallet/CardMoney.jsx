import { Card, Row } from "react-bootstrap";
import "./CardMoney.css";

const CardMoney = ({ price, onSelect, isSelected }) => {
  const handleSelect = () => {
    onSelect(price);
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
            <span style={{ textAlign: "center" }}>{price} VNĐ</span>
          </Row>
          {isSelected && (
            <div style={{ position: "absolute", top: "10px", right: "10px" }}>
              <input type="checkbox" checked readOnly className="ui-checkbox" />
            </div>
          )}
        </Card.Body>
      </Card>
    </div>
  );
};

export default CardMoney;
