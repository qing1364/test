export function LineChartMock({ data }: { data: number[] }) {
  const max = Math.max(...data, 1);

  return (
    <div className="line-chart">
      {data.map((value, index) => (
        <span
          key={index}
          style={{
            height: `${Math.max(12, (value / max) * 100)}%`
          }}
        />
      ))}
    </div>
  );
}

export function BarChartMock({ data }: { data: { name: string; value: number }[] }) {
  const max = Math.max(...data.map((item) => item.value), 1);

  return (
    <div className="bar-chart">
      {data.map((item) => (
        <div className="bar-row" key={item.name}>
          <span>{item.name}</span>
          <div>
            <b style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
          <strong>{item.value}</strong>
        </div>
      ))}
    </div>
  );
}

export function DonutLegend({ data }: { data: { name: string; value: number }[] }) {
  return (
    <div className="donut-legend">
      {data.map((item, index) => (
        <div className="quota-line" key={item.name}>
          <span>
            <i style={{ background: ["#2c7a64", "#54a38d", "#b46a3c", "#426c9c", "#8464a5"][index] }} />
            {item.name}
          </span>
          <strong>{item.value}%</strong>
        </div>
      ))}
    </div>
  );
}
