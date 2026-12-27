package com.cineseat.catalog.model;
import jakarta.persistence.*;
@Entity @Table(name="events")
public class EventItem{
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 public String title,category,venue,date,poster,city; public int price;
 public EventItem(){}
 public EventItem(String t,String c,String v,String d,int p,String poster,String city){title=t;category=c;venue=v;date=d;price=p;this.poster=poster;this.city=city;}
}
