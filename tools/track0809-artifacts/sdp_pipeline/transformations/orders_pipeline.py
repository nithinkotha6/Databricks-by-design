"""Three-layer orders pipeline written with open-source Spark Declarative Pipelines (pyspark.pipelines).

bronze_orders       streaming table    reads the JSON order files that land in SDP_LANDING (incremental: new files only)
silver_orders       streaming table    cleaned orders, reads bronze_orders as a stream
gold_region_sales   materialized view  revenue per region, reads silver_orders
gold_customer_sales materialized view  revenue per customer, reads silver_orders

SDP_FAIL_AT makes ONE dataset blow up on a negative price, so a run can show what the other flows do:
  none | gold_customer | silver
"""

import os

from pyspark import pipelines as dp
from pyspark.sql import functions as F

LANDING = os.environ["SDP_LANDING"]
FAIL_AT = os.environ.get("SDP_FAIL_AT", "none")
ORDERS_DDL = "order_id long, customer_id long, price double, region string, order_ts timestamp"


def guard(price_col, where):
    if FAIL_AT != where:
        return price_col
    return F.when(price_col < 0, F.raise_error(F.lit("negative price in " + where))).otherwise(price_col)


@dp.table(name="bronze_orders", comment="raw order files, appended as they land")
def bronze_orders():
    return spark.readStream.format("json").schema(ORDERS_DDL).load(LANDING)


@dp.table(name="silver_orders", comment="orders with a price and a region")
def silver_orders():
    df = spark.readStream.table("bronze_orders").where("price is not null and region is not null")
    return df.withColumn("price", guard(F.col("price"), "silver"))


@dp.materialized_view(name="gold_region_sales", comment="revenue per region")
def gold_region_sales():
    return (
        spark.read.table("silver_orders")
        .groupBy("region")
        .agg(F.count("*").alias("orders"), F.round(F.sum("price"), 2).alias("revenue"))
    )


@dp.materialized_view(name="gold_customer_sales", comment="revenue per customer")
def gold_customer_sales():
    return (
        spark.read.table("silver_orders")
        .withColumn("price", guard(F.col("price"), "gold_customer"))
        .groupBy("customer_id")
        .agg(F.count("*").alias("orders"), F.round(F.sum("price"), 2).alias("revenue"))
    )
