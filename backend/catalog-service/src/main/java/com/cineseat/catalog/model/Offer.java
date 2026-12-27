package com.cineseat.catalog.model;
import jakarta.persistence.*;
@Entity @Table(name="offers")
public class Offer{
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 public String title,code,description;
 public Offer(){}
 public Offer(String t,String c,String d){title=t;code=c;description=d;}
}
