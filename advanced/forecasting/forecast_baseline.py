\"\"\"Illustrative demand baseline. Input CSV columns: date, demand.\"\"\"
import pandas as pd
from sklearn.linear_model import LinearRegression

DATA_FILE = "demand_history.csv"

def main():
    data = pd.read_csv(DATA_FILE, parse_dates=["date"]).sort_values("date")
    if not {"date", "demand"}.issubset(data.columns):
        raise ValueError("CSV must contain date and demand columns")
    data["day_index"] = (data["date"] - data["date"].min()).dt.days
    model = LinearRegression().fit(data[["day_index"]], data["demand"])
    next_day = int(data["day_index"].max()) + 1
    prediction = max(0, float(model.predict(pd.DataFrame({"day_index": [next_day]}))[0]))
    print(f"Next-day baseline demand estimate: {prediction:.2f}")

if __name__ == "__main__":
    main()
